// ============================================================
// CBE BloodConnect - Blood Request Routes
// Common ACTIVE requests (visible to every donor), blood-group
// summary, active count, find blood search.
// ============================================================
const express = require('express');
const router = express.Router();
const BloodRequest = require('../models/BloodRequest');
const Donor = require('../models/Donor');
const DonorMatch = require('../models/DonorMatch');
const RequestStatusHistory = require('../models/RequestStatusHistory');
const { auth, optionalAuth } = require('../middleware/auth');
const { ACTIVE_STATUSES, BLOOD_GROUPS } = require('../config/constants');
const { haversineKm, formatDistance, timeAgo } = require('../utils/helpers');

const ACTIVE_QUERY = { status: { $in: ACTIVE_STATUSES } };

// Public & Logged-in: total count of requests + blood group breakdown
router.get('/active/summary', optionalAuth, async (req, res) => {
  try {
    const all = await BloodRequest.find({}).select('bloodGroup status -_id').lean();
    const active = all.filter((r) => ACTIVE_STATUSES.includes(r.status));
    const fulfilled = all.filter((r) => r.status === 'FULFILLED');
    const responded = all.filter((r) => r.status === 'DONOR_RESPONDED');

    const byGroup = {};
    const allByGroup = {};
    BLOOD_GROUPS.forEach((g) => {
      byGroup[g] = 0;
      allByGroup[g] = 0;
    });

    active.forEach((r) => (byGroup[r.bloodGroup] = (byGroup[r.bloodGroup] || 0) + 1));
    all.forEach((r) => (allByGroup[r.bloodGroup] = (allByGroup[r.bloodGroup] || 0) + 1));

    return res.json({
      totalActive: active.length,
      pendingCount: active.length,
      totalRequests: all.length,
      fulfilledCount: fulfilled.length,
      respondedCount: responded.length,
      byBloodGroup: byGroup,
      allByGroup,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

// All requests list (active + completed/fulfilled + latest status notifications)
router.get('/all', optionalAuth, async (req, res) => {
  try {
    const allRequests = await BloodRequest.find({})
      .select('requestId requesterId bloodGroup unitsRequired hospitalName locationName urgency status requiredDate requiredTime latitude longitude createdAt updatedAt')
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean();

    let donor = null;
    if (req.user && req.user.role === 'donor') {
      donor = await Donor.findOne({ userId: req.user._id });
    }

    const bloodRequestIds = allRequests.map((r) => r._id);
    const requestCodes = allRequests.map((r) => r.requestId);

    const [matchAgg, historyDocs] = await Promise.all([
      bloodRequestIds.length
        ? DonorMatch.aggregate([
            { $match: { bloodRequestId: { $in: bloodRequestIds } } },
            {
              $group: {
                _id: '$bloodRequestId',
                respondedCount: {
                  $sum: { $cond: [{ $ne: ['$responseStatus', 'PENDING'] }, 1, 0] },
                },
                acceptedCount: {
                  $sum: { $cond: [{ $eq: ['$responseStatus', 'ACCEPTED'] }, 1, 0] },
                },
              },
            },
          ])
        : [],
      requestCodes.length
        ? RequestStatusHistory.find({ requestId: { $in: requestCodes } })
            .sort({ createdAt: -1 })
            .limit(40)
            .lean()
        : [],
    ]);

    const matchMap = new Map(matchAgg.map((m) => [String(m._id), m]));
    const reqByCode = new Map(allRequests.map((r) => [r.requestId, r]));
    const latestHistoryMap = new Map();
    for (const h of historyDocs) {
      if (!latestHistoryMap.has(h.requestId)) latestHistoryMap.set(h.requestId, h);
    }

    const recentUpdates = historyDocs
      .filter((h) => ['FULFILLED', 'DONOR_RESPONDED', 'DONORS_NOTIFIED', 'CANCELLED'].includes(h.status))
      .slice(0, 8)
      .map((h) => {
        const reqObj = reqByCode.get(h.requestId);
        return {
          _id: h._id,
          bloodRequestId: reqObj?._id || null,
          requestId: h.requestId,
          bloodGroup: reqObj?.bloodGroup || '',
          hospitalName: reqObj?.hospitalName || '',
          locationName: reqObj?.locationName || '',
          urgency: reqObj?.urgency || 'Normal',
          currentStatus: reqObj?.status || h.status,
          status: h.status,
          note: h.note,
          changedBy: h.changedBy,
          when: timeAgo(h.createdAt),
        };
      });

    const data = allRequests.map((r) => {
      const mStats = matchMap.get(String(r._id));
      const latest = latestHistoryMap.get(r.requestId);
      const isFulfilled = r.status === 'FULFILLED';
      const isPending = ACTIVE_STATUSES.includes(r.status);
      return {
        _id: r._id,
        requestId: r.requestId,
        bloodGroup: r.bloodGroup,
        unitsRequired: r.unitsRequired,
        hospitalName: r.hospitalName,
        locationName: r.locationName,
        urgency: r.urgency,
        status: r.status,
        isFulfilled,
        isPending,
        acceptedCount: mStats?.acceptedCount || 0,
        respondedCount: mStats?.respondedCount || 0,
        latestNote: latest?.note || '',
        updatedAgo: timeAgo(latest?.createdAt || r.updatedAt || r.createdAt),
        requiredDate: r.requiredDate,
        requiredTime: r.requiredTime,
        createdAt: r.createdAt,
        createdAgo: timeAgo(r.createdAt),
        isMatching: donor ? donor.bloodGroup === r.bloodGroup : false,
        distance: donor && r.latitude != null
          ? formatDistance(haversineKm(donor.latitude, donor.longitude, r.latitude, r.longitude))
          : null,
      };
    });

    return res.json({ total: data.length, requests: data, recentUpdates });
  } catch (err) {
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

// Common ACTIVE request list
router.get('/active', optionalAuth, async (req, res) => {
  try {
    const active = await BloodRequest.find(ACTIVE_QUERY)
      .sort({ urgency: -1, createdAt: -1 })
      .lean();

    let donor = null;
    if (req.user && req.user.role === 'donor') {
      donor = await Donor.findOne({ userId: req.user._id });
    }

    const data = active.map((r) => ({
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
      isMatching: donor ? donor.bloodGroup === r.bloodGroup : false,
      distance: donor && r.latitude != null
        ? formatDistance(haversineKm(donor.latitude, donor.longitude, r.latitude, r.longitude))
        : null,
    }));

    return res.json({ total: data.length, requests: data });
  } catch (err) {
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

// Get a single request by _id (donor view details)
router.get('/:id', auth, async (req, res) => {
  try {
    const r = await BloodRequest.findById(req.params.id);
    if (!r) return res.status(404).json({ message: 'Request not found.' });

    let donor = null;
    let match = null;
    if (req.user.role === 'donor') {
      donor = await Donor.findOne({ userId: req.user._id });
      if (donor) {
        const DonorMatch = require('../models/DonorMatch');
        match = await DonorMatch.findOne({ bloodRequestId: r._id, donorId: donor._id });
      }
    }

    let requesterMobile = null;
    let requesterEmail = null;
    if (donor && match && match.responseStatus === 'ACCEPTED' && r.requesterId) {
      const Requester = require('../models/Requester');
      const reqDoc = await Requester.findById(r.requesterId).lean();
      if (reqDoc) {
        requesterMobile = reqDoc.mobile;
        requesterEmail = reqDoc.email;
      }
    }

    return res.json({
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
      message: r.message,
      requesterName: r.requesterName,
      requesterMobile,
      requesterEmail,
      createdAt: r.createdAt,
      expiresAt: r.expiresAt,
      createdAgo: timeAgo(r.createdAt),
      isMatching: donor ? donor.bloodGroup === r.bloodGroup : false,
      myResponse: match ? match.responseStatus : null,
      distance: donor
        ? formatDistance(haversineKm(donor.latitude, donor.longitude, r.latitude, r.longitude))
        : null,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Something went wrong.' });
  }
});

module.exports = router;
