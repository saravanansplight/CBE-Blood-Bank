// ============================================================
// CBE BloodConnect - Admin Routes
// ============================================================
const express = require('express');
const router = express.Router();

const User = require('../models/User');
const Donor = require('../models/Donor');
const Requester = require('../models/Requester');
const BloodRequest = require('../models/BloodRequest');
const DonorMatch = require('../models/DonorMatch');
const RequestStatusHistory = require('../models/RequestStatusHistory');
const Location = require('../models/Location');
const Notification = require('../models/Notification');
const { auth, authorize } = require('../middleware/auth');
const { ACTIVE_STATUSES, BLOOD_GROUPS } = require('../config/constants');
const { timeAgo } = require('../utils/helpers');

// ---------- ADMIN DASHBOARD ----------
router.get('/dashboard', auth, authorize('admin'), async (req, res) => {
  try {
    const [
      totalDonors, activeDonors, totalActiveRequests,
      normalRequests, urgentRequests, criticalRequests,
      totalResponses, totalRequesters, requesters,
    ] = await Promise.all([
      Donor.countDocuments({}),
      Donor.countDocuments({ isActive: true }),
      BloodRequest.countDocuments({ status: { $in: ACTIVE_STATUSES } }),
      BloodRequest.countDocuments({ status: { $in: ACTIVE_STATUSES }, urgency: 'Normal' }),
      BloodRequest.countDocuments({ status: { $in: ACTIVE_STATUSES }, urgency: 'Urgent' }),
      BloodRequest.countDocuments({ status: { $in: ACTIVE_STATUSES }, urgency: 'Critical' }),
      DonorMatch.countDocuments({ responseStatus: { $in: ['ACCEPTED', 'REJECTED'] } }),
      Requester.countDocuments({}),
      Requester.find().select('userId').lean(),
    ]);

    const reqUserIds = requesters.map((r) => r.userId).filter(Boolean);
    const reqUsers = reqUserIds.length
      ? await User.find({ _id: { $in: reqUserIds } }).select('isActive').lean()
      : [];
    const reqUserActiveMap = new Map(reqUsers.map((u) => [String(u._id), u.isActive !== false]));
    const activeRequesters = requesters.filter((r) => reqUserActiveMap.get(String(r.userId)) !== false).length;
    const activeUsers = activeDonors + activeRequesters;

    return res.json({
      stats: {
        totalDonors, activeDonors, totalActiveRequests,
        normalRequests, urgentRequests, criticalRequests,
        totalResponses, totalRequesters, activeRequesters, activeUsers,
      },
    });
  } catch (err) {
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

// ---------- DONOR MANAGEMENT ----------
router.get('/donors', auth, authorize('admin'), async (req, res) => {
  try {
    const donors = await Donor.find().sort({ createdAt: -1 }).lean();
    const data = donors.map((d) => ({
      _id: d._id,
      fullName: d.fullName, // reflects latest name change immediately
      username: d.username,
      bloodGroup: d.bloodGroup,
      locationName: d.locationName,
      availabilityStatus: d.availabilityStatus,
      isVerified: d.isVerified,
      isActive: d.isActive,
      email: d.email,
      mobile: d.mobile,
      age: d.age,
      gender: d.gender,
      createdAt: d.createdAt,
    }));
    return res.json({ donors: data });
  } catch (err) {
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

router.patch('/donors/:id/verify', auth, authorize('admin'), async (req, res) => {
  try {
    const d = await Donor.findById(req.params.id);
    if (!d) return res.status(404).json({ message: 'Donor not found.' });
    d.isVerified = !d.isVerified;
    await d.save();
    return res.json({ message: `Donor ${d.isVerified ? 'verified' : 'unverified'}.`, donor: d });
  } catch (err) { return res.status(500).json({ message: 'Something went wrong.' }); }
});

router.patch('/donors/:id/activate', auth, authorize('admin'), async (req, res) => {
  try {
    const d = await Donor.findById(req.params.id);
    if (!d) return res.status(404).json({ message: 'Donor not found.' });
    d.isActive = !d.isActive;
    await d.save();
    await User.updateOne({ _id: d.userId }, { isActive: d.isActive });
    return res.json({ message: `Donor ${d.isActive ? 'activated' : 'deactivated'}.`, donor: d });
  } catch (err) { return res.status(500).json({ message: 'Something went wrong.' }); }
});

// ---------- REQUESTER MANAGEMENT ----------
router.get('/requesters', auth, authorize('admin'), async (req, res) => {
  try {
    const requesters = await Requester.find().sort({ createdAt: -1 }).lean();
    const userIds = requesters.map((r) => r.userId).filter(Boolean);
    const requesterIds = requesters.map((r) => r._id);

    const [users, reqCounts] = await Promise.all([
      userIds.length ? User.find({ _id: { $in: userIds } }).select('isActive').lean() : [],
      requesterIds.length
        ? BloodRequest.aggregate([
            { $match: { requesterId: { $in: requesterIds } } },
            { $group: { _id: '$requesterId', count: { $sum: 1 } } },
          ])
        : [],
    ]);

    const userMap = new Map(users.map((u) => [String(u._id), u.isActive !== false]));
    const countMap = new Map(reqCounts.map((c) => [String(c._id), c.count]));

    const data = requesters.map((r) => ({
      _id: r._id,
      fullName: r.fullName,
      username: r.username,
      email: r.email,
      mobile: r.mobile,
      isActive: userMap.get(String(r.userId)) !== false,
      requestCount: countMap.get(String(r._id)) || 0,
      createdAt: r.createdAt,
    }));
    return res.json({ requesters: data });
  } catch (err) {
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

// ---------- REQUEST MANAGEMENT ----------
router.get('/requests', auth, authorize('admin'), async (req, res) => {
  try {
    const requests = await BloodRequest.find().sort({ createdAt: -1 }).lean();
    const requesterIds = [...new Set(requests.map((r) => String(r.requesterId)).filter(Boolean))];
    const requestIds = requests.map((r) => r._id);

    const [requesters, matchStats] = await Promise.all([
      requesterIds.length ? Requester.find({ _id: { $in: requesterIds } }).select('mobile email').lean() : [],
      requestIds.length
        ? DonorMatch.aggregate([
            { $match: { bloodRequestId: { $in: requestIds } } },
            {
              $group: {
                _id: '$bloodRequestId',
                matchedCount: { $sum: 1 },
                responseCount: {
                  $sum: { $cond: [{ $in: ['$responseStatus', ['ACCEPTED', 'REJECTED']] }, 1, 0] },
                },
                acceptedCount: {
                  $sum: { $cond: [{ $eq: ['$responseStatus', 'ACCEPTED'] }, 1, 0] },
                },
              },
            },
          ])
        : [],
    ]);

    const requesterMap = new Map(requesters.map((rq) => [String(rq._id), rq]));
    const matchMap = new Map(matchStats.map((m) => [String(m._id), m]));

    const data = requests.map((r) => {
      const rq = requesterMap.get(String(r.requesterId));
      const ms = matchMap.get(String(r._id));
      return {
        _id: r._id,
        requestId: r.requestId,
        requesterName: r.requesterName,
        requesterMobile: rq?.mobile || '',
        bloodGroup: r.bloodGroup,
        unitsRequired: r.unitsRequired,
        hospitalName: r.hospitalName,
        locationName: r.locationName,
        urgency: r.urgency,
        status: r.status,
        matchedCount: ms?.matchedCount || 0,
        responseCount: ms?.responseCount || 0,
        acceptedCount: ms?.acceptedCount || 0,
        createdAt: r.createdAt,
        createdAgo: timeAgo(r.createdAt),
      };
    });
    return res.json({ requests: data });
  } catch (err) { return res.status(500).json({ message: 'Something went wrong.' }); }
});

router.get('/requests/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const r = await BloodRequest.findById(req.params.id);
    if (!r) return res.status(404).json({ message: 'Request not found.' });
    const [requester, matches, history] = await Promise.all([
      Requester.findById(r.requesterId).select('mobile email').lean(),
      DonorMatch.find({ bloodRequestId: r._id }).sort({ distanceKm: 1 }).lean(),
      RequestStatusHistory.find({ requestId: r.requestId }).sort({ createdAt: 1 }).lean(),
    ]);
    const donorIds = matches.map((m) => m.donorId).filter(Boolean);
    const donors = donorIds.length ? await Donor.find({ _id: { $in: donorIds } }).select('mobile locationName').lean() : [];
    const donorMap = new Map(donors.map((d) => [String(d._id), d]));

    return res.json({
      request: {
        ...r.toObject(),
        requesterMobile: requester?.mobile || '',
        requesterEmail: requester?.email || '',
        createdAgo: timeAgo(r.createdAt),
      },
      matches: matches.map((m) => {
        const d = donorMap.get(String(m.donorId));
        return {
          donorName: m.donorName,
          donorMobile: d?.mobile || '',
          donorLocation: d?.locationName || '',
          bloodGroup: m.bloodGroup,
          distanceKm: m.distanceKm,
          matchScore: m.matchScore,
          responseStatus: m.responseStatus,
          respondedAgo: timeAgo(m.respondedAt),
        };
      }),
      history: history.map((h) => ({ status: h.status, note: h.note, changedBy: h.changedBy, when: timeAgo(h.createdAt) })),
    });
  } catch (err) { return res.status(500).json({ message: 'Something went wrong.' }); }
});

router.patch('/requests/:id/status', auth, authorize('admin'), async (req, res) => {
  try {
    const { status } = req.body;
    const valid = ['MATCHING', 'DONORS_NOTIFIED', 'DONOR_RESPONDED', 'FULFILLED', 'CANCELLED', 'EXPIRED', 'NO_RESPONSE'];
    if (!valid.includes(status)) return res.status(400).json({ message: 'Invalid status.' });
    const r = await BloodRequest.findById(req.params.id);
    if (!r) return res.status(404).json({ message: 'Request not found.' });
    const old = r.status;
    r.status = status;
    await r.save();
    await RequestStatusHistory.create({
      requestId: r.requestId,
      status,
      note: status === 'FULFILLED' ? `Request fulfilled — marked FULFILLED by admin.` : `Status changed ${old} → ${status} by admin.`,
      changedBy: req.user.username,
    });

    if (status === 'FULFILLED' || status === 'CANCELLED') {
      const notifs = [];
      if (r.requesterId) {
        notifs.push({
          requesterId: r.requesterId,
          recipientRole: 'requester',
          requestId: r.requestId,
          bloodRequestId: r._id,
          title: status === 'FULFILLED' ? `Request ${r.requestId} Fulfilled` : `Request ${r.requestId} Cancelled`,
          message: `Your ${r.bloodGroup} request for ${r.hospitalName} was marked ${status} by admin.`,
          notificationType: 'STATUS_UPDATE',
          urgency: r.urgency,
        });
      }
      const acceptedMatches = await DonorMatch.find({ bloodRequestId: r._id, responseStatus: 'ACCEPTED' }).lean();
      acceptedMatches.forEach((m) => {
        notifs.push({
          donorId: m.donorId,
          recipientRole: 'donor',
          requestId: r.requestId,
          bloodRequestId: r._id,
          title: status === 'FULFILLED' ? `Request ${r.requestId} Fulfilled` : `Request ${r.requestId} Cancelled`,
          message: `${r.bloodGroup} blood request for ${r.hospitalName} has been marked ${status} by admin.`,
          notificationType: 'STATUS_UPDATE',
          urgency: r.urgency,
        });
      });
      if (notifs.length) await Notification.insertMany(notifs);
    }

    return res.json({ message: `Request status updated to ${status}.`, status });
  } catch (err) { return res.status(500).json({ message: 'Something went wrong.' }); }
});

// ---------- ANALYTICS ----------
router.get('/analytics', auth, authorize('admin'), async (req, res) => {
  try {
    const totalDonors = await Donor.countDocuments({});
    const availableDonors = await Donor.countDocuments({ isActive: true, availabilityStatus: 'Available' });

    const byBloodGroup = {};
    const byLocation = {};
    BLOOD_GROUPS.forEach((g) => (byBloodGroup[g] = { donors: 0, requests: 0 }));

    // Donors by blood group
    const donorAgg = await Donor.aggregate([{ $group: { _id: '$bloodGroup', count: { $sum: 1 } } }]);
    donorAgg.forEach((d) => (byBloodGroup[d._id].donors = d.count));

    // Requests by blood group + location
    const reqBloodAgg = await BloodRequest.aggregate([{ $group: { _id: '$bloodGroup', count: { $sum: 1 } } }]);
    reqBloodAgg.forEach((d) => { if (byBloodGroup[d._id]) byBloodGroup[d._id].requests = d.count; });

    const reqLocAgg = await BloodRequest.aggregate([{ $group: { _id: '$locationName', count: { $sum: 1 } } }]);
    reqLocAgg.forEach((d) => (byLocation[d._id] = d.count));

    const statusCounts = {};
    const statusAgg = await BloodRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
    statusAgg.forEach((d) => (statusCounts[d._id] = d.count));

    const accepted = await DonorMatch.countDocuments({ responseStatus: 'ACCEPTED' });
    const rejected = await DonorMatch.countDocuments({ responseStatus: 'REJECTED' });
    const notified = await Notification.countDocuments({});

    return res.json({
      totalDonors,
      availableDonors,
      byBloodGroup,
      byLocation,
      statusCounts,
      donorResponses: { accepted, rejected, total: accepted + rejected },
      notificationsSent: notified,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

module.exports = router;
