UPDATE `events` SET `eventType` = 'NON-PREMIER' WHERE upper(trim(`eventType`)) IN ('STANDARD', 'CASUAL');
