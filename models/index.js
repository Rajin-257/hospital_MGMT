import { DataTypes } from 'sequelize';
import { sequelize } from '../config/database.js';
import { newId } from '../utils/ids.js';

const idField = {
  type: DataTypes.STRING(30),
  primaryKey: true,
  defaultValue: () => newId(),
};

export const User = sequelize.define(
  'User',
  {
    id: idField,
    username: { type: DataTypes.STRING, allowNull: false, unique: true },
    email: { type: DataTypes.STRING, allowNull: true },
    mobile: { type: DataTypes.STRING, allowNull: true },
    passwordHash: { type: DataTypes.STRING, allowNull: false, field: 'password_hash' },
    role: {
      type: DataTypes.ENUM('SUPER_ADMIN', 'HOSPITAL', 'AGENCY'),
      allowNull: false,
    },
    hospitalId: { type: DataTypes.STRING(30), allowNull: true, field: 'hospital_id' },
    agencyId: { type: DataTypes.STRING(30), allowNull: true, field: 'agency_id' },
    status: {
      type: DataTypes.ENUM('ACTIVE', 'INACTIVE'),
      allowNull: false,
      defaultValue: 'ACTIVE',
    },
  },
  { tableName: 'users' }
);

export const Hospital = sequelize.define(
  'Hospital',
  {
    id: { type: DataTypes.STRING(30), primaryKey: true, defaultValue: () => newId() },
    name: { type: DataTypes.STRING, allowNull: false },
    email: { type: DataTypes.STRING, allowNull: true },
    mobile: { type: DataTypes.STRING, allowNull: true },
    status: {
      type: DataTypes.ENUM('ACTIVE', 'INACTIVE'),
      allowNull: false,
      defaultValue: 'ACTIVE',
    },
  },
  { tableName: 'hospitals' }
);

export const Agency = sequelize.define(
  'Agency',
  {
    id: { type: DataTypes.STRING(30), primaryKey: true, defaultValue: () => newId() },
    name: { type: DataTypes.STRING, allowNull: false },
    hospitalId: { type: DataTypes.STRING(30), allowNull: true, field: 'hospital_id' },
    status: {
      type: DataTypes.ENUM('ACTIVE', 'INACTIVE'),
      allowNull: false,
      defaultValue: 'ACTIVE',
    },
  },
  { tableName: 'agencies' }
);

export const Worker = sequelize.define(
  'Worker',
  {
    id: { type: DataTypes.STRING(30), primaryKey: true, defaultValue: () => newId() },
    hospitalId: { type: DataTypes.STRING(30), allowNull: false, field: 'hospital_id' },
    agencyId: { type: DataTypes.STRING(30), allowNull: false, field: 'agency_id' },
    name: { type: DataTypes.STRING, allowNull: false },
    workerCode: { type: DataTypes.STRING, allowNull: false, field: 'worker_code' },
    entryDate: { type: DataTypes.DATEONLY, allowNull: false, field: 'entry_date' },
    attend: {
      type: DataTypes.ENUM('PENDING', 'YES', 'NO'),
      allowNull: false,
      defaultValue: 'PENDING',
    },
    passportEncrypted: { type: DataTypes.TEXT, allowNull: false, field: 'passport_encrypted' },
    passportLookupHash: { type: DataTypes.STRING, allowNull: false, field: 'passport_lookup_hash' },
    createdById: { type: DataTypes.STRING(30), allowNull: false, field: 'created_by' },
  },
  { tableName: 'workers' }
);

export const MedicalReport = sequelize.define(
  'MedicalReport',
  {
    id: { type: DataTypes.STRING(30), primaryKey: true, defaultValue: () => newId() },
    workerId: { type: DataTypes.STRING(30), allowNull: false, field: 'worker_id' },
    hospitalId: { type: DataTypes.STRING(30), allowNull: false, field: 'hospital_id' },
    filePath: { type: DataTypes.STRING, allowNull: false, field: 'file_path' },
    originalFilename: { type: DataTypes.STRING, allowNull: false, field: 'original_filename' },
    mimeType: { type: DataTypes.STRING, allowNull: false, field: 'mime_type' },
    fileSize: { type: DataTypes.INTEGER, allowNull: false, field: 'file_size' },
    details: { type: DataTypes.TEXT, allowNull: true },
    status: {
      type: DataTypes.ENUM('PENDING', 'FIT', 'UNFIT', 'FAILED_UP'),
      allowNull: false,
      defaultValue: 'PENDING',
    },
    uploadedById: { type: DataTypes.STRING(30), allowNull: false, field: 'uploaded_by' },
    uploadedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      field: 'uploaded_at',
    },
  },
  {
    tableName: 'medical_reports',
    updatedAt: false,
    createdAt: false,
  }
);

export const ReportStatusHistory = sequelize.define(
  'ReportStatusHistory',
  {
    id: { type: DataTypes.STRING(30), primaryKey: true, defaultValue: () => newId() },
    reportId: { type: DataTypes.STRING(30), allowNull: false, field: 'report_id' },
    previousStatus: {
      type: DataTypes.ENUM('PENDING', 'FIT', 'UNFIT', 'FAILED_UP'),
      allowNull: true,
      field: 'previous_status',
    },
    newStatus: {
      type: DataTypes.ENUM('PENDING', 'FIT', 'UNFIT', 'FAILED_UP'),
      allowNull: false,
      field: 'new_status',
    },
    changedById: { type: DataTypes.STRING(30), allowNull: false, field: 'changed_by' },
    changeReason: { type: DataTypes.TEXT, allowNull: true, field: 'change_reason' },
  },
  {
    tableName: 'report_status_history',
    updatedAt: false,
    createdAt: 'created_at',
  }
);

export const AuditLog = sequelize.define(
  'AuditLog',
  {
    id: { type: DataTypes.STRING(30), primaryKey: true, defaultValue: () => newId() },
    userId: { type: DataTypes.STRING(30), allowNull: true, field: 'user_id' },
    action: { type: DataTypes.STRING, allowNull: false },
    entityType: { type: DataTypes.STRING, allowNull: true, field: 'entity_type' },
    entityId: { type: DataTypes.STRING, allowNull: true, field: 'entity_id' },
    metadata: { type: DataTypes.JSON, allowNull: true },
    ipAddress: { type: DataTypes.STRING, allowNull: true, field: 'ip_address' },
  },
  {
    tableName: 'audit_logs',
    updatedAt: false,
    createdAt: 'created_at',
  }
);

export const UserSession = sequelize.define(
  'UserSession',
  {
    id: { type: DataTypes.STRING(128), primaryKey: true },
    userId: { type: DataTypes.STRING(30), allowNull: true, field: 'user_id' },
    sessionData: { type: DataTypes.TEXT('long'), allowNull: false, field: 'session_data' },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
  },
  {
    tableName: 'user_sessions',
    updatedAt: false,
    createdAt: 'created_at',
  }
);

export const PublicReportAccessToken = sequelize.define(
  'PublicReportAccessToken',
  {
    id: { type: DataTypes.STRING(30), primaryKey: true, defaultValue: () => newId() },
    workerId: { type: DataTypes.STRING(30), allowNull: false, field: 'worker_id' },
    tokenHash: { type: DataTypes.STRING, allowNull: false, field: 'token_hash' },
    expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' },
    usedAt: { type: DataTypes.DATE, allowNull: true, field: 'used_at' },
  },
  {
    tableName: 'public_report_access_tokens',
    updatedAt: false,
    createdAt: 'created_at',
  }
);

export const Broadcast = sequelize.define(
  'Broadcast',
  {
    id: { type: DataTypes.STRING(30), primaryKey: true, defaultValue: () => newId() },
    title: { type: DataTypes.STRING, allowNull: false },
    message: { type: DataTypes.TEXT, allowNull: false },
    hospitalId: { type: DataTypes.STRING(30), allowNull: true, field: 'hospital_id' },
    createdById: { type: DataTypes.STRING(30), allowNull: false, field: 'created_by' },
  },
  {
    tableName: 'broadcasts',
    updatedAt: false,
    createdAt: 'created_at',
  }
);

Hospital.hasMany(User, { foreignKey: 'hospitalId', as: 'users' });
User.belongsTo(Hospital, { foreignKey: 'hospitalId', as: 'hospital' });

Agency.hasMany(User, { foreignKey: 'agencyId', as: 'users' });
User.belongsTo(Agency, { foreignKey: 'agencyId', as: 'agency' });

Hospital.hasMany(Agency, { foreignKey: 'hospitalId', as: 'agencies' });
Agency.belongsTo(Hospital, { foreignKey: 'hospitalId', as: 'hospital' });

Hospital.hasMany(Worker, { foreignKey: 'hospitalId', as: 'workers' });
Worker.belongsTo(Hospital, { foreignKey: 'hospitalId', as: 'hospital' });

Agency.hasMany(Worker, { foreignKey: 'agencyId', as: 'workers' });
Worker.belongsTo(Agency, { foreignKey: 'agencyId', as: 'agency' });

User.hasMany(Worker, { foreignKey: 'createdById', as: 'workersCreated' });
Worker.belongsTo(User, { foreignKey: 'createdById', as: 'createdBy' });

Worker.hasMany(MedicalReport, { foreignKey: 'workerId', as: 'reports' });
MedicalReport.belongsTo(Worker, { foreignKey: 'workerId', as: 'worker' });

Hospital.hasMany(MedicalReport, { foreignKey: 'hospitalId', as: 'reports' });
MedicalReport.belongsTo(Hospital, { foreignKey: 'hospitalId', as: 'hospital' });

User.hasMany(MedicalReport, { foreignKey: 'uploadedById', as: 'reportsUploaded' });
MedicalReport.belongsTo(User, { foreignKey: 'uploadedById', as: 'uploadedBy' });

MedicalReport.hasMany(ReportStatusHistory, { foreignKey: 'reportId', as: 'history' });
ReportStatusHistory.belongsTo(MedicalReport, { foreignKey: 'reportId', as: 'report' });
ReportStatusHistory.belongsTo(User, { foreignKey: 'changedById', as: 'changedBy' });

User.hasMany(AuditLog, { foreignKey: 'userId', as: 'auditLogs' });
AuditLog.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(UserSession, { foreignKey: 'userId', as: 'sessions' });
UserSession.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Worker.hasMany(PublicReportAccessToken, { foreignKey: 'workerId', as: 'accessTokens' });
PublicReportAccessToken.belongsTo(Worker, { foreignKey: 'workerId', as: 'worker' });

Hospital.hasMany(Broadcast, { foreignKey: 'hospitalId', as: 'broadcasts' });
Broadcast.belongsTo(Hospital, { foreignKey: 'hospitalId', as: 'hospital' });
Broadcast.belongsTo(User, { foreignKey: 'createdById', as: 'createdBy' });

export { sequelize };

export default {
  sequelize,
  User,
  Hospital,
  Agency,
  Worker,
  MedicalReport,
  ReportStatusHistory,
  AuditLog,
  UserSession,
  PublicReportAccessToken,
  Broadcast,
};
