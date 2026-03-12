const AuditLog = require('../models/AuditLog');

/**
 * Middleware to automatically log all API operations
 * Tracks: Action, Entity, User, IP, Changes, Status
 */
const auditLoggingMiddleware = async (req, res, next) => {
  try {
    // Store original end function
    const originalEnd = res.end;
    const originalJson = res.json;

    // Track response data
    let responseData = null;
    let responseStatus = res.statusCode;

    // Override json method
    res.json = function (data) {
      responseData = data;
      return originalJson.call(this, data);
    };

    // Override end method
    res.end = function (...args) {
      // Log after response is sent
      setImmediate(() => {
        createAuditLog(req, res, responseStatus, responseData);
      });
      return originalEnd.apply(res, args);
    };

    next();
  } catch (error) {
    console.error('Audit logging middleware error:', error);
    next();
  }
};

/**
 * Create audit log entry
 */
async function createAuditLog(req, res, status, responseData) {
  try {
    // Skip non-mutating operations if needed
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method.toUpperCase())) {
      // Optionally skip logging GET requests to reduce log volume
      // Comment out if you want to log all operations
      // return;
    }

    const user = req.user;
    if (!user) return; // Only log authenticated requests

    // Determine action type
    const action = getActionFromMethod(req.method);
    const { entityType, entityId } = extractEntityInfo(req);

    // Check for errors
    const isSuccess = status >= 200 && status < 300;

    // Build audit log
    const auditLogData = {
      tenantId: user.tenantId || req.body?.tenantId,
      userId: user._id,
      userName: user.name || user.email,
      userRole: user.role,
      action: action,
      entityType: entityType,
      entityId: entityId,
      entityName: req.body?.entityName || responseData?.data?.name,
      status: isSuccess ? 'SUCCESS' : 'FAILED',
      errorMessage: !isSuccess ? responseData?.message || 'Request failed' : null,
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('user-agent'),
      description: `${req.method} ${req.path} - ${status}`,
      metadata: {
        module: extractModuleFromPath(req.path),
        endpoint: req.path,
        method: req.method,
        responseTime: Date.now() - req.startTime,
      },
    };

    // Add changes if applicable (for update operations)
    if (req.method === 'PUT' || req.method === 'PATCH') {
      auditLogData.changes = {
        before: req.body?.before,
        after: req.body,
      };
    }

    // Create audit log
    await AuditLog.create(auditLogData);
  } catch (error) {
    console.error('Error creating audit log:', error);
    // Don't throw error - audit logging should not break the application
  }
}

/**
 * Helper function to determine action from HTTP method
 */
function getActionFromMethod(method) {
  const methodToAction = {
    GET: 'READ',
    POST: 'CREATE',
    PUT: 'UPDATE',
    PATCH: 'UPDATE',
    DELETE: 'DELETE',
  };
  return methodToAction[method.toUpperCase()] || 'READ';
}

/**
 * Helper function to extract entity information from request
 */
function extractEntityInfo(req) {
  const pathParts = req.path.split('/').filter(Boolean);
  let entityType = 'Unknown';
  let entityId = null;

  // Map routes to entity types
  const routeToEntityMap = {
    'employees': 'Employee',
    'leaves': 'Leave',
    'attendance': 'Attendance',
    'payroll': 'Payroll',
    'expenses': 'Expense',
    'assets': 'Asset',
    'complaints': 'Complaint',
    'users': 'User',
    'settings': 'Settings',
    'notifications': 'Notification',
    'requests': 'Request',
    'wfh-requests': 'WFHRequest',
    'feedback': 'PerformanceFeedback',
    'onboarding': 'OnboardingChecklist',
    'offboarding': 'OffboardingRequest',
    'kpi': 'KPI',
    'okr': 'OKR',
  };

  // Find entity type from route
  for (let part of pathParts) {
    if (routeToEntityMap[part]) {
      entityType = routeToEntityMap[part];
      // Entity ID is usually next to resource type
      const index = pathParts.indexOf(part);
      if (index + 1 < pathParts.length && isValidObjectId(pathParts[index + 1])) {
        entityId = pathParts[index + 1];
      }
      break;
    }
  }

  // Fallback: try to extract ID from path
  if (!entityId) {
    for (let part of pathParts) {
      if (isValidObjectId(part)) {
        entityId = part;
        break;
      }
    }
  }

  return { entityType, entityId };
}

/**
 * Helper function to extract module from path
 */
function extractModuleFromPath(path) {
  const module = path.split('/')[2]; // /api/module/...
  return module || 'unknown';
}

/**
 * Helper to check if string is valid MongoDB ObjectId
 */
function isValidObjectId(id) {
  return /^[0-9a-fA-F]{24}$/.test(id);
}

/**
 * Manual audit logging function for complex operations
 */
async function manualAuditLog(userId, tenantId, action, entityType, entityId, changes = null, description = null) {
  try {
    const user = await require('../models/User').findById(userId);
    
    await AuditLog.create({
      tenantId,
      userId,
      userName: user?.name || 'System',
      userRole: user?.role || 'system',
      action,
      entityType,
      entityId,
      status: 'SUCCESS',
      description: description,
      changes: changes,
      metadata: {
        module: 'manual',
        method: 'MANUAL',
      },
    });
  } catch (error) {
    console.error('Error in manual audit log:', error);
  }
}

/**
 * Function to query audit logs
 */
async function queryAuditLogs(filters = {}, limit = 100, skip = 0) {
  try {
    const query = {};
    
    if (filters.tenantId) query.tenantId = filters.tenantId;
    if (filters.userId) query.userId = filters.userId;
    if (filters.action) query.action = filters.action;
    if (filters.entityType) query.entityType = filters.entityType;
    if (filters.dateFrom || filters.dateTo) {
      query.createdAt = {};
      if (filters.dateFrom) query.createdAt.$gte = new Date(filters.dateFrom);
      if (filters.dateTo) query.createdAt.$lte = new Date(filters.dateTo);
    }

    const logs = await AuditLog.find(query)
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip)
      .populate('userId', 'name email');

    const total = await AuditLog.countDocuments(query);

    return {
      data: logs,
      total,
      limit,
      skip,
      hasMore: skip + limit < total,
    };
  } catch (error) {
    console.error('Error querying audit logs:', error);
    throw error;
  }
}

module.exports = {
  auditLoggingMiddleware,
  manualAuditLog,
  queryAuditLogs,
};
