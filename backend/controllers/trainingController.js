const Training = require('../models/Training');
const Employee = require('../models/Employee');
const Certification = require('../models/Certification');
const { manualAuditLog } = require('../middleware/auditLogging');

exports.createTraining = async (req, res) => {
  try {
    const {
      trainingName,
      description,
      trainingType,
      isInternal,
      trainingStartDate,
      trainingEndDate,
      durationValue,
      durationUnit,
      location,
      trainerId,
      applicableToDesignations,
      applicableToDepartments,
      linkedCertification,
      hasAssessment,
      passingScore,
      requiresRenewal,
      renewalFrequencyValue,
      renewalFrequencyUnit,
      cost,
      maxParticipants,
    } = req.body;

    const training = new Training({
      tenantId: req.user.tenantId,
      trainingName,
      description,
      trainingType,
      isInternal,
      trainingStartDate,
      trainingEndDate,
      duration: {
        value: durationValue,
        unit: durationUnit,
      },
      location,
      trainedBy: trainerId,
      applicableToDesignations,
      applicableToDepartments,
      linkedCertification,
      hasAssessment,
      passingScore,
      requiresRenewal,
      renewalFrequency: {
        value: renewalFrequencyValue,
        unit: renewalFrequencyUnit,
      },
      cost,
      maxParticipants,
      createdBy: req.user._id,
    });

    await training.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'CREATE',
      'Training',
      training._id,
      null,
      `Created training ${trainingName}`
    );

    res.status(201).json({ message: 'Training created', data: training });
  } catch (error) {
    res.status(500).json({ message: 'Error creating training', error: error.message });
  }
};

exports.getTrainings = async (req, res) => {
  try {
    const { trainingType, status = 'SCHEDULED', limit = 10, skip = 0 } = req.query;

    const query = { tenantId: req.user.tenantId };
    if (trainingType) query.trainingType = trainingType;
    if (status) query.status = status;

    const trainings = await Training.find(query)
      .populate('trainedBy', 'name')
      .sort({ trainingStartDate: 1 })
      .limit(parseInt(limit))
      .skip(parseInt(skip));

    const total = await Training.countDocuments(query);

    res.json({ data: trainings, total, limit: parseInt(limit), skip: parseInt(skip) });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching trainings' });
  }
};

exports.getTrainingById = async (req, res) => {
  try {
    const training = await Training.findById(req.params.id)
      .populate('trainedBy', 'name email')
      .populate('linkedCertification', 'certificationName');

    if (!training) {
      return res.status(404).json({ message: 'Training not found' });
    }

    res.json({ data: training });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching training' });
  }
};

exports.assignEmployeesToTraining = async (req, res) => {
  try {
    const { employeeIds } = req.body;
    const training = await Training.findById(req.params.id);

    if (!training) {
      return res.status(404).json({ message: 'Training not found' });
    }

    // Add participants
    const newParticipants = employeeIds.map((empId) => ({
      employee: empId,
      status: 'ASSIGNED',
    }));

    training.participants.push(...newParticipants);
    await training.save();

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'UPDATE',
      'Training',
      training._id,
      { employeeCount: employeeIds.length },
      `Assigned ${employeeIds.length} employees to training`
    );

    res.json({ message: 'Employees assigned to training', data: training });
  } catch (error) {
    res.status(500).json({ message: 'Error assigning employees' });
  }
};

exports.markTrainingCompleted = async (req, res) => {
  try {
    const { employeeId, score, remarks } = req.body;
    const training = await Training.findById(req.params.id);

    if (!training) {
      return res.status(404).json({ message: 'Training not found' });
    }

    // Find participant and update
    const participant = training.participants.find(
      (p) => p.employee.toString() === employeeId
    );

    if (!participant) {
      return res.status(400).json({ message: 'Employee not assigned to this training' });
    }

    participant.status = 'COMPLETED';
    participant.completionDate = new Date();
    participant.score = score;
    participant.remarks = remarks;

    await training.save();

    // If certification linked, create employee certification record
    if (training.linkedCertification) {
      // Implementation for EmployeeCertification would follow
    }

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'UPDATE',
      'Training',
      training._id,
      { employeeId, score },
      `Marked training completed for employee`
    );

    res.json({ message: 'Training marked completed', data: participant });
  } catch (error) {
    res.status(500).json({ message: 'Error marking training completed' });
  }
};

exports.updateTrainingStatus = async (req, res) => {
  try {
    const { status } = req.body;
    const training = await Training.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!training) {
      return res.status(404).json({ message: 'Training not found' });
    }

    await manualAuditLog(
      req.user._id,
      req.user.tenantId,
      'UPDATE',
      'Training',
      training._id,
      { status },
      `Updated training status to ${status}`
    );

    res.json({ message: 'Training status updated', data: training });
  } catch (error) {
    res.status(500).json({ message: 'Error updating training status' });
  }
};

exports.getTrainingReport = async (req, res) => {
  try {
    const training = await Training.findById(req.params.id).populate(
      'participants.employee',
      'name employeeCode department'
    );

    if (!training) {
      return res.status(404).json({ message: 'Training not found' });
    }

    const report = {
      trainingName: training.trainingName,
      startDate: training.trainingStartDate,
      endDate: training.trainingEndDate,
      totalParticipants: training.participants.length,
      completed: training.participants.filter((p) => p.status === 'COMPLETED').length,
      inProgress: training.participants.filter((p) => p.status === 'IN_PROGRESS').length,
      absent: training.participants.filter((p) => p.status === 'ABSENT').length,
      participants: training.participants,
    };

    res.json({ data: report });
  } catch (error) {
    res.status(500).json({ message: 'Error generating training report' });
  }
};
