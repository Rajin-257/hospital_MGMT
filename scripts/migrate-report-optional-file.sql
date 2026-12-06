-- Allow a medical report without a PDF (status/details only).
-- Safe to run more than once. The app also does this automatically on start.
ALTER TABLE medical_reports MODIFY file_path varchar(255) NULL;
ALTER TABLE medical_reports MODIFY original_filename varchar(255) NULL;
ALTER TABLE medical_reports MODIFY mime_type varchar(255) NULL;
ALTER TABLE medical_reports MODIFY file_size int NULL;

DESCRIBE medical_reports;
