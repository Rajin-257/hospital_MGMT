# Backup Procedures

## Database

```bash
mysqldump -u root -p medical_report_system > backups/db-%DATE%.sql
```

Restore:

```bash
mysql -u root -p medical_report_system < backups/db-YYYYMMDD.sql
```

## Report files

Copy the private report directory (default `./storage/reports`) to secure backup storage:

```bash
xcopy /E /I /Y storage\reports backups\reports-%DATE%
```

## Schedule

- Daily DB dump
- Daily report-file sync
- Retain at least 14 days
- Test restore monthly
