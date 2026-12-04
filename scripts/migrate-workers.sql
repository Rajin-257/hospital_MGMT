ALTER TABLE workers ADD COLUMN IF NOT EXISTS worker_code varchar(191) NULL;
ALTER TABLE workers ADD COLUMN IF NOT EXISTS entry_date date NULL;

-- attend enum column
SET @exists := (
  SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'workers' AND COLUMN_NAME = 'attend'
);
SET @sql := IF(
  @exists = 0,
  "ALTER TABLE workers ADD COLUMN attend ENUM('PENDING','YES','NO') NOT NULL DEFAULT 'PENDING'",
  'SELECT 1'
);
PREPARE s FROM @sql; EXECUTE s; DEALLOCATE PREPARE s;

UPDATE workers SET entry_date = DATE(created_at) WHERE entry_date IS NULL;

SET @rn := 0;
UPDATE workers
SET worker_code = CONCAT('W', LPAD((@rn := @rn + 1), 5, '0'))
WHERE worker_code IS NULL OR worker_code = '';

ALTER TABLE workers MODIFY worker_code varchar(191) NOT NULL;
ALTER TABLE workers MODIFY entry_date date NOT NULL;

DESCRIBE workers;
SELECT id, worker_code, entry_date, attend, name FROM workers;
