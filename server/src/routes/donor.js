// ============================================================
// CBE BloodConnect - Donor Routes
// Dashboard, editable profile, matching requests, accept/reject
// ============================================================
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');

const Donor = require('../models/Donor');
const Requester = require('../models/Requester');
const BloodRequest = require('../models/BloodRequest');
const DonorMatch = require('../models/DonorMatch');
const Notification = require('../models/Notification');
const RequestStatusHistory = require('../models/RequestStatusHistory');
const Location = require('../models/Location');
const { auth, authorize } = require('../middleware/auth');
const { ACTIVE_STATUSES, AVAILABILITY_STATUS } = require('../config/constants');
const { haversineKm, formatDistance, timeAgo } = require('../utils/helpers');

// Helper to get the logged-in donor document
async function getDonor(req) {
  return Donor.findOne({ userId: req.user._id });
}

// ---------- DONOR DASHBOARD (scoped strictly to this donor's blood group) ----------
router.get('/dashboard', auth, authorize('donor'), async (req, res) => {
  try {
    const donor = await getDonor(req);
    if (!donor) return res.status(404).json({ message: 'Donor profile not found.' });

    const [activeMatchingDocs, unreadCount, acceptedMatches] = await Promise.all([
      BloodRequest.find({
        bloodGroup: donor.bloodGroup,
        status: { $in: ACTIVE_STATUSES },
      }).sort({ urgency: -1, createdAt: -1 }).lean(),
      Notification.countDocuments({ donorId: donor._id, isRead: false }),
      DonorMatch.find({ donorId: donor._id, responseStatus: 'ACCEPTED' }).sort({ respondedAt: -1, createdAt: -1 }).lean(),
    ]);

    const acceptedReqIds = acceptedMatches.map((m) => m.bloodRequestId).filter(Boolean);
    const acceptedReqDocs = acceptedReqIds.length
      ? await BloodRequest.find({ _id: { $in: acceptedReqIds } }).lean()
      : [];
    const reqMap = new Map(acceptedReqDocs.map((r) => [String(r._id), r]));

    const requesterIds = [...new Set(acceptedReqDocs.map((r) => String(r.requesterId)).filter(Boolean))];
    const requesterDocs = requesterIds.length
      ? await Requester.find({ _id: { $in: requesterIds } }).select('mobile email fullName').lean()
      : [];
    const requesterMap = new Map(requesterDocs.map((rq) => [String(rq._id), rq]));

    const myMatches = activeMatchingDocs.length
      ? await DonorMatch.find({ donorId: donor._id, bloodRequestId: { $in: activeMatchingDocs.map((r) => r._id) } }).lean()
      : [];
    const activeMatchMap = new Map(myMatches.map((m) => [String(m.bloodRequestId), m]));

    const matchingList = activeMatchingDocs.slice(0, 5).map((r) => ({
      _id: r._id,
      requestId: r.requestId,
      bloodGroup: r.bloodGroup,
      unitsRequired: r.unitsRequired,
      hospitalName: r.hospitalName,
      locationName: r.locationName,
      urgency: r.urgency,
      status: r.status,
      createdAgo: timeAgo(r.createdAt),
      distance: formatDistance(haversineKm(donor.latitude, donor.longitude, r.latitude, r.longitude)),
      isMatching: true,
      myResponse: activeMatchMap.get(String(r._id))?.responseStatus || 'PENDING',
    }));

    const acceptedList = acceptedMatches
      .map((m) => {
        const r = reqMap.get(String(m.bloodRequestId));
        if (!r) return null;
        const rq = requesterMap.get(String(r.requesterId));
        return {
          _id: r._id,
          requestId: r.requestId,
          bloodGroup: r.bloodGroup,
          unitsRequired: r.unitsRequired,
          hospitalName: r.hospitalName,
          locationName: r.locationName,
          urgency: r.urgency,
          status: r.status,
          requesterName: rq?.fullName || r.requesterName,
          requesterMobile: rq?.mobile || '',
          createdAgo: timeAgo(r.createdAt),
          respondedAgo: timeAgo(m.respondedAt || m.updatedAt),
          distance: r.latitude != null ? formatDistance(haversineKm(donor.latitude, donor.longitude, r.latitude, r.longitude)) : null,
          isMatching: true,
          myResponse: 'ACCEPTED',
        };
      })
      .filter(Boolean);

    const fulfilledAcceptedCount = acceptedList.filter((item) => item.status === 'FULFILLED').length;

    return res.json({
      donor: {
        _id: donor._id,
        fullName: donor.fullName,
        username: donor.username,
        email: donor.email,
        mobile: donor.mobile,
        bloodGroup: donor.bloodGroup,
        age: donor.age,
        gender: donor.gender,
        locationName: donor.locationName,
        availabilityStatus: donor.availabilityStatus,
        lastDonationDate: donor.lastDonationDate,
        isVerified: donor.isVerified,
        createdAt: donor.createdAt,
      },
      stats: {
        activeRequests: activeMatchingDocs.length,
        matchingRequests: activeMatchingDocs.length,
        unreadCount,
        acceptedCount: acceptedList.length,
        fulfilledAcceptedCount,
      },
      matchingList,
      acceptedList: acceptedList.slice(0, 5),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

// ---------- EDIT PROFILE (dynamic name reflected everywhere) ----------
router.put('/profile', auth, authorize('donor'), async (req, res) => {
  try {
    const donor = await getDonor(req);
    if (!donor) return res.status(404).json({ message: 'Donor profile not found.' });

    const {
      fullName, username, email, mobile, age, gender, locationName,
      availabilityStatus, lastDonationDate,
    } = req.body;

    if (!fullName || fullName.trim().length < 2) {
      return res.status(400).json({ message: 'Display name must be at least 2 characters.' });
    }
    if (!email || !mobile) {
      return res.status(400).json({ message: 'Email and mobile are required.' });
    }

    const ageNum = age != null ? parseInt(age, 10) : donor.age;
    if (isNaN(ageNum) || ageNum < 18 || ageNum > 65) {
      return res.status(400).json({ message: 'Age must be between 18 and 65.' });
    }

    let locationChanged = false;
    if (locationName && locationName !== donor.locationName) {
      const loc = await Location.findOne({ locationName, isActive: true });
      if (!loc) return res.status(400).json({ message: 'Please select a valid Coimbatore location.' });
      donor.locationId = loc._id;
      donor.locationName = loc.locationName;
      donor.latitude = loc.latitude;
      donor.longitude = loc.longitude;
      locationChanged = true;
    }

    // Username change (where permitted, must remain unique)
    if (username && username.toLowerCase() !== donor.username) {
      const User = require('../models/User');
      const taken = await User.findOne({ username: username.toLowerCase(), _id: { $ne: req.user._id } });
      if (taken) return res.status(409).json({ message: 'That username is already taken.' });
      await User.updateOne({ _id: req.user._id }, { username: username.toLowerCase() });
      donor.username = username.toLowerCase();
    }

    donor.fullName = fullName.trim();
    donor.email = email.toLowerCase();
    donor.mobile = mobile;
    donor.age = ageNum;
    if (gender) donor.gender = gender;
    if (AVAILABILITY_STATUS.includes(availabilityStatus)) donor.availabilityStatus = availabilityStatus;
    donor.lastDonationDate = lastDonationDate || null;

    await donor.save();

    // Keep email synced on User record for Mail ID login
    const User = require('../models/User');
    await User.updateOne({ _id: req.user._id }, { email: donor.email });

    // Keep the donor's name in sync across match records so requester/admin see the new name
    await DonorMatch.updateMany({ donorId: donor._id }, { donorName: donor.fullName });

    return res.json({
      message: 'Profile updated successfully!',
      donor: {
        _id: donor._id,
        fullName: donor.fullName,
        username: donor.username,
        email: donor.email,
        mobile: donor.mobile,
        bloodGroup: donor.bloodGroup,
        age: donor.age,
        gender: donor.gender,
        locationName: donor.locationName,
        availabilityStatus: donor.availabilityStatus,
        lastDonationDate: donor.lastDonationDate,
      },
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Something went wrong. Please try again.' });
  }
});

// Change password
router.put('/password', auth, authorize('donor'), async (req, res) => {
  try {
    const User = require('../models/User');
    const { currentPassword, newPassword } = req.body;
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return res.status(400).json({ message: 'New password must be at least 6 characters.' });
    }
    const match = await bcrypt.compare(currentPassword, req.user.passwordHash);
    if (!match) return res.status(400).json({ message: 'Current password is incorrect.' });
    req.user.passwordHash = await bcrypt.hash(newPassword, 10);
    await req.user.save();
    return res.json({ message: 'Password changed successfully.' });
  } catch (err) {
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

// ---------- MY MATCHING & ACCEPTED REQUESTS (strictly donor's blood group + accepted) ----------
router.get('/matching', auth, authorize('donor'), async (req, res) => {
  try {
    const donor = await getDonor(req);
    if (!donor) return res.status(404).json({ message: 'Donor profile not found.' });

    const [requests, myMatches, acceptedMatches] = await Promise.all([
      BloodRequest.find({
        bloodGroup: donor.bloodGroup,
        status: { $in: ACTIVE_STATUSES },
      }).sort({ urgency: -1, createdAt: -1 }).lean(),
      DonorMatch.find({ donorId: donor._id }).lean(),
      DonorMatch.find({ donorId: donor._id, responseStatus: 'ACCEPTED' }).sort({ respondedAt: -1, createdAt: -1 }).lean(),
    ]);

    const matchMap = {};
    myMatches.forEach((m) => (matchMap[m.bloodRequestId?.toString()] = m));

    const data = requests.map((r) => {
      const m = matchMap[r._id.toString()];
      return {
        _id: r._id,
        requestId: r.requestId,
        bloodGroup: r.bloodGroup,
        unitsRequired: r.unitsRequired,
        hospitalName: r.hospitalName,
        locationName: r.locationName,
        urgency: r.urgency,
        status: r.status,
        requiredDate: r.requiredDate,
        requiredTime: r.requiredTime,
        createdAt: r.createdAt,
        createdAgo: timeAgo(r.createdAt),
        distance: formatDistance(haversineKm(donor.latitude, donor.longitude, r.latitude, r.longitude)),
        isMatching: true,
        myResponse: m ? m.responseStatus : 'PENDING',
      };
    });

    const acceptedReqIds = acceptedMatches.map((m) => m.bloodRequestId).filter(Boolean);
    const acceptedReqDocs = acceptedReqIds.length
      ? await BloodRequest.find({ _id: { $in: acceptedReqIds } }).lean()
      : [];
    const acceptedReqMap = new Map(acceptedReqDocs.map((r) => [String(r._id), r]));

    const requesterIds = [...new Set(acceptedReqDocs.map((r) => String(r.requesterId)).filter(Boolean))];
    const requesterDocs = requesterIds.length
      ? await Requester.find({ _id: { $in: requesterIds } }).select('mobile email fullName').lean()
      : [];
    const requesterMap = new Map(requesterDocs.map((rq) => [String(rq._id), rq]));

    const acceptedRequests = acceptedMatches
      .map((m) => {
        const r = acceptedReqMap.get(String(m.bloodRequestId));
        if (!r) return null;
        const rq = requesterMap.get(String(r.requesterId));
        return {
          _id: r._id,
          requestId: r.requestId,
          bloodGroup: r.bloodGroup,
          unitsRequired: r.unitsRequired,
          hospitalName: r.hospitalName,
          locationName: r.locationName,
          urgency: r.urgency,
          status: r.status,
          requesterName: rq?.fullName || r.requesterName,
          requesterMobile: rq?.mobile || '',
          requiredDate: r.requiredDate,
          requiredTime: r.requiredTime,
          createdAt: r.createdAt,
          createdAgo: timeAgo(r.createdAt),
          respondedAgo: timeAgo(m.respondedAt || m.updatedAt),
          distance: r.latitude != null ? formatDistance(haversineKm(donor.latitude, donor.longitude, r.latitude, r.longitude)) : null,
          isMatching: true,
          myResponse: 'ACCEPTED',
        };
      })
      .filter(Boolean);

    return res.json({
      total: data.length,
      requests: data,
      acceptedCount: acceptedRequests.length,
      acceptedRequests,
      bloodGroup: donor.bloodGroup,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

// ---------- ACCEPT a matching request ----------
router.post('/:id/accept', auth, authorize('donor'), async (req, res) => {
  try {
    const donor = await getDonor(req);
    const bloodRequest = await BloodRequest.findById(req.params.id);
    if (!bloodRequest) return res.status(404).json({ message: 'Request not found.' });

    if (!ACTIVE_STATUSES.includes(bloodRequest.status)) {
      return res.status(400).json({ message: 'This request is no longer active.' });
    }
    if (donor.bloodGroup !== bloodRequest.bloodGroup) {
      return res.status(403).json({ message: 'This request does not match your blood group.' });
    }

    const match = await DonorMatch.findOneAndUpdate(
      { bloodRequestId: bloodRequest._id, donorId: donor._id },
      { responseStatus: 'ACCEPTED', respondedAt: new Date() },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    match.requestId = bloodRequest.requestId;
    match.bloodGroup = donor.bloodGroup;
    match.donorName = donor.fullName;
    await match.save();

    // Update request status to DONOR_RESPONDED + always log history for requester & admin visibility
    if (!['DONOR_RESPONDED', 'FULFILLED'].includes(bloodRequest.status)) {
      bloodRequest.status = 'DONOR_RESPONDED';
      await bloodRequest.save();
    }

    await Promise.all([
      RequestStatusHistory.create({
        requestId: bloodRequest.requestId,
        status: 'DONOR_RESPONDED',
        note: `Donor ${donor.fullName} accepted this request.`,
        changedBy: donor.username,
      }),
      Notification.deleteMany({ donorId: donor._id, requestId: bloodRequest.requestId }),
      bloodRequest.requesterId
        ? Notification.create({
            requesterId: bloodRequest.requesterId,
            recipientRole: 'requester',
            requestId: bloodRequest.requestId,
            bloodRequestId: bloodRequest._id,
            title: `Donor ${donor.fullName} Accepted!`,
            message: `${donor.fullName} (${donor.bloodGroup}) has accepted your blood request for ${bloodRequest.hospitalName}. Contact: ${donor.mobile}`,
            notificationType: 'DONOR_ACCEPTED',
            urgency: bloodRequest.urgency,
          })
        : Promise.resolve(),
    ]);

    return res.json({ message: 'You have accepted this request. The requester will be notified.', match });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

// ---------- REJECT a matching request ----------
router.post('/:id/reject', auth, authorize('donor'), async (req, res) => {
  try {
    const donor = await getDonor(req);
    const bloodRequest = await BloodRequest.findById(req.params.id);
    if (!bloodRequest) return res.status(404).json({ message: 'Request not found.' });

    if (donor.bloodGroup !== bloodRequest.bloodGroup) {
      return res.status(403).json({ message: 'This request does not match your blood group.' });
    }

    await Promise.all([
      DonorMatch.findOneAndUpdate(
        { bloodRequestId: bloodRequest._id, donorId: donor._id },
        {
          responseStatus: 'REJECTED',
          respondedAt: new Date(),
          requestId: bloodRequest.requestId,
          bloodGroup: donor.bloodGroup,
          donorName: donor.fullName,
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      ),
      // Donor should no longer receive duplicate notifications for this request
      Notification.deleteMany({ donorId: donor._id, requestId: bloodRequest.requestId }),
      RequestStatusHistory.create({
        requestId: bloodRequest.requestId,
        status: bloodRequest.status,
        note: `Donor ${donor.fullName} declined this request.`,
        changedBy: donor.username,
      }),
      bloodRequest.requesterId
        ? Notification.create({
            requesterId: bloodRequest.requesterId,
            recipientRole: 'requester',
            requestId: bloodRequest.requestId,
            bloodRequestId: bloodRequest._id,
            title: `Donor ${donor.fullName} Unavailable`,
            message: `${donor.fullName} (${donor.bloodGroup}) could not take your request for ${bloodRequest.hospitalName}. Other matching donors remain notified.`,
            notificationType: 'DONOR_REJECTED',
            urgency: bloodRequest.urgency,
          })
        : Promise.resolve(),
    ]);

    return res.json({ message: 'You have declined this request. You will not be notified about it again.' });
  } catch (err) {
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

module.exports = router;
