-- ============================================================================
-- Department of Migrant Workers (DMW) - Regional Office XII
-- Inquiry Management System (IMS) - Production MySQL/MariaDB Database Script
-- Domain: https://ims.dole12.com
-- Target Database: ims_db
-- Engine / Charset: InnoDB / utf8mb4 / utf8mb4_unicode_ci
-- Compatible with: MySQL 5.7+ / MySQL 8.0+ / MariaDB 10.3+ & phpMyAdmin
-- NOTE: Non-destructive script. Does NOT drop or overwrite existing tables.
-- ============================================================================

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+08:00";
SET NAMES utf8mb4;

-- ============================================================================
-- 1. DATABASE CREATION
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `ims_db`
  DEFAULT CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `ims_db`;

-- ============================================================================
-- 2. CORE SYSTEM TABLES
-- ============================================================================

CREATE TABLE IF NOT EXISTS `regional_office_info` (
  `id` VARCHAR(64) NOT NULL,
  `officeName` VARCHAR(200) NOT NULL,
  `address` TEXT NOT NULL,
  `contactNumber` VARCHAR(100) NOT NULL,
  `emailAddress` VARCHAR(191) NOT NULL,
  `googleMapsUrl` TEXT NULL DEFAULT NULL,
  `googleMapsEmbedUrl` TEXT NULL DEFAULT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `system_settings` (
  `id` VARCHAR(64) NOT NULL,
  `settingKey` VARCHAR(100) NOT NULL,
  `settingValue` TEXT NULL DEFAULT NULL,
  `description` VARCHAR(255) NULL DEFAULT NULL,
  `isPublic` TINYINT(1) NOT NULL DEFAULT 0,
  `updatedByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_system_settings_key` (`settingKey`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `system_statuses` (
  `id` VARCHAR(64) NOT NULL,
  `module` VARCHAR(50) NOT NULL,
  `statusCode` VARCHAR(64) NOT NULL,
  `statusLabel` VARCHAR(100) NOT NULL,
  `sortOrder` INT NOT NULL DEFAULT 0,
  `isActive` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_system_statuses_module_code` (`module`, `statusCode`),
  KEY `idx_system_statuses_module` (`module`, `isActive`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ci_sessions` (
  `id` VARCHAR(128) NOT NULL,
  `ip_address` VARCHAR(45) NOT NULL,
  `timestamp` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `data` BLOB NOT NULL,
  PRIMARY KEY (`id`),
  KEY `ci_sessions_timestamp` (`timestamp`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 3. USER MANAGEMENT AND AUTHENTICATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS `divisions` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `code` VARCHAR(20) NULL DEFAULT NULL,
  `description` TEXT NOT NULL,
  `focalPerson` VARCHAR(150) NULL DEFAULT NULL,
  `email` VARCHAR(191) NULL DEFAULT NULL,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_divisions_name` (`name`),
  KEY `idx_divisions_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `positions` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(150) NOT NULL,
  `code` VARCHAR(50) NULL DEFAULT NULL,
  `roleScope` VARCHAR(50) NULL DEFAULT NULL,
  `description` TEXT NULL DEFAULT NULL,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_positions_title` (`title`),
  KEY `idx_positions_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `roles` (
  `id` VARCHAR(64) NOT NULL,
  `roleName` VARCHAR(50) NOT NULL,
  `description` VARCHAR(255) NULL DEFAULT NULL,
  `isSystem` TINYINT(1) NOT NULL DEFAULT 1,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_roles_name` (`roleName`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `permissions` (
  `id` VARCHAR(64) NOT NULL,
  `permissionKey` VARCHAR(100) NOT NULL,
  `module` VARCHAR(64) NOT NULL,
  `description` VARCHAR(255) NULL DEFAULT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_permissions_key` (`permissionKey`),
  KEY `idx_permissions_module` (`module`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `role_permissions` (
  `id` VARCHAR(64) NOT NULL,
  `roleId` VARCHAR(64) NOT NULL,
  `permissionId` VARCHAR(64) NOT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_role_permissions_pair` (`roleId`, `permissionId`),
  KEY `idx_role_permissions_permission` (`permissionId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(64) NOT NULL,
  `fullName` VARCHAR(150) NOT NULL,
  `username` VARCHAR(100) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `password` VARCHAR(255) NULL DEFAULT NULL,
  `role` ENUM('OHDOS', 'DMW Personnel', 'Administrator', 'PACD') NOT NULL,
  `roleId` VARCHAR(64) NULL DEFAULT NULL,
  `division` VARCHAR(100) NULL DEFAULT NULL,
  `divisionId` VARCHAR(64) NULL DEFAULT NULL,
  `position` VARCHAR(150) NULL DEFAULT NULL,
  `positionId` VARCHAR(64) NULL DEFAULT NULL,
  `contactNumber` VARCHAR(50) NULL DEFAULT NULL,
  `ohdoLocationId` VARCHAR(64) NULL DEFAULT NULL,
  `ohdoName` VARCHAR(150) NULL DEFAULT NULL,
  `assignedProvince` VARCHAR(100) NULL DEFAULT NULL,
  `assignedMunicipality` VARCHAR(100) NULL DEFAULT NULL,
  `assignedMunicipalities` JSON NULL,
  `provinceId` VARCHAR(64) NULL DEFAULT NULL,
  `municipalityId` VARCHAR(64) NULL DEFAULT NULL,
  `officeAddress` TEXT NULL DEFAULT NULL,
  `officeContactNumber` VARCHAR(100) NULL DEFAULT NULL,
  `officeEmailAddress` VARCHAR(191) NULL DEFAULT NULL,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `dateCreated` DATE NULL DEFAULT NULL,
  `lastLoginAt` DATETIME NULL DEFAULT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_username` (`username`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_role_status` (`role`, `status`),
  KEY `idx_users_division` (`division`),
  KEY `idx_users_municipality` (`assignedMunicipality`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_roles` (
  `id` VARCHAR(64) NOT NULL,
  `userId` VARCHAR(64) NOT NULL,
  `roleId` VARCHAR(64) NOT NULL,
  `assignedByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `assignedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_roles_pair` (`userId`, `roleId`),
  KEY `idx_user_roles_role` (`roleId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 4. OFW MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS `ofws` (
  `id` VARCHAR(64) NOT NULL,
  `ofwId` VARCHAR(50) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `contactNumber` VARCHAR(50) NOT NULL,
  `email` VARCHAR(191) NULL DEFAULT NULL,
  `provinceId` VARCHAR(64) NULL DEFAULT NULL,
  `province` VARCHAR(100) NULL DEFAULT NULL,
  `municipalityId` VARCHAR(64) NULL DEFAULT NULL,
  `municipalityCity` VARCHAR(100) NOT NULL,
  `barangayId` VARCHAR(64) NULL DEFAULT NULL,
  `barangay` VARCHAR(150) NULL DEFAULT NULL,
  `passportNumber` VARCHAR(50) NULL DEFAULT NULL,
  `countryOfEmployment` VARCHAR(100) NULL DEFAULT NULL,
  `dateRegistered` DATE NULL DEFAULT NULL,
  `registeredByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ofws_ofwId` (`ofwId`),
  KEY `idx_ofws_name` (`name`),
  KEY `idx_ofws_contact` (`contactNumber`),
  KEY `idx_ofws_municipality` (`municipalityCity`),
  KEY `idx_ofws_passport` (`passportNumber`),
  KEY `idx_ofws_loc_hierarchy` (`municipalityId`, `provinceId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ofw_duplicate_audits` (
  `id` VARCHAR(64) NOT NULL,
  `action` VARCHAR(100) NOT NULL,
  `survivorOfwId` VARCHAR(64) NULL DEFAULT NULL,
  `removedOfwIdValue` VARCHAR(64) NULL DEFAULT NULL,
  `survivorSnapshot` JSON NULL,
  `removedSnapshot` JSON NULL,
  `preservedCounts` JSON NULL,
  `notes` TEXT NULL DEFAULT NULL,
  `performedByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ofw_dup_survivor` (`survivorOfwId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ofw_flagged_reviews` (
  `id` VARCHAR(64) NOT NULL,
  `flagType` VARCHAR(100) NOT NULL,
  `severity` ENUM('HIGH', 'MEDIUM', 'LOW') NOT NULL DEFAULT 'MEDIUM',
  `subjectName` VARCHAR(150) NOT NULL,
  `ofwId` VARCHAR(50) NULL DEFAULT NULL,
  `recordId` VARCHAR(64) NULL DEFAULT NULL,
  `referenceNumber` VARCHAR(64) NULL DEFAULT NULL,
  `discrepancy` TEXT NOT NULL,
  `recommendation` TEXT NOT NULL,
  `status` ENUM('Pending Review', 'Reviewed & Verified', 'Merged', 'Dismissed') NOT NULL DEFAULT 'Pending Review',
  `dateFlagged` DATETIME NOT NULL,
  `resolutionNotes` TEXT NULL DEFAULT NULL,
  `resolvedAt` DATETIME NULL DEFAULT NULL,
  `resolvedByUserId` VARCHAR(64) NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ofw_flagged_ofw` (`ofwId`),
  KEY `idx_ofw_flagged_status` (`status`, `severity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 5. ASSISTANCE MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS `ofw_assistance` (
  `id` VARCHAR(64) NOT NULL,
  `referenceNumber` VARCHAR(64) NOT NULL,
  `ofwRecordId` VARCHAR(64) NULL DEFAULT NULL,
  `ofwId` VARCHAR(50) NOT NULL,
  `ofwName` VARCHAR(150) NOT NULL,
  `ofwContact` VARCHAR(50) NOT NULL,
  `ofwEmail` VARCHAR(191) NULL DEFAULT NULL,
  `ofwMunicipalityCity` VARCHAR(100) NULL DEFAULT NULL,
  `passportNumber` VARCHAR(50) NULL DEFAULT NULL,
  `countryOfEmployment` VARCHAR(100) NULL DEFAULT NULL,
  `ohdoLocationId` VARCHAR(64) NULL DEFAULT NULL,
  `ohdoName` VARCHAR(150) NULL DEFAULT NULL,
  `deskOfficerId` VARCHAR(64) NOT NULL,
  `deskOfficerName` VARCHAR(150) NOT NULL,
  `deskOfficerPosition` VARCHAR(150) NULL DEFAULT NULL,
  `assistanceDateTime` DATETIME NOT NULL,
  `concernCategoryId` VARCHAR(64) NULL DEFAULT NULL,
  `concernCategory` VARCHAR(150) NOT NULL,
  `concern` TEXT NOT NULL,
  `assistanceProvided` TEXT NOT NULL,
  `actionType` ENUM('assisted_only', 'dmw_referral', 'agency_endorsement', 'dmw_referral_and_agency_endorsement') NOT NULL DEFAULT 'assisted_only',
  `status` ENUM('Completed', 'Referred', 'Endorsed', 'Referred and Endorsed') NOT NULL DEFAULT 'Completed',
  `remarks` TEXT NULL DEFAULT NULL,
  `referralId` VARCHAR(64) NULL DEFAULT NULL,
  `referralReferenceNumber` VARCHAR(64) NULL DEFAULT NULL,
  `programId` VARCHAR(64) NULL DEFAULT NULL,
  `specialTrackingCode` VARCHAR(30) NULL DEFAULT NULL,
  `endorsementId` VARCHAR(64) NULL DEFAULT NULL,
  `endorsementNumber` VARCHAR(64) NULL DEFAULT NULL,
  `agencyId` VARCHAR(64) NULL DEFAULT NULL,
  `isFeedbackEligible` TINYINT(1) NOT NULL DEFAULT 0,
  `feedbackToken` VARCHAR(64) NULL DEFAULT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_ofw_assistance_ref` (`referenceNumber`),
  KEY `idx_ofw_assistance_ofwId` (`ofwId`),
  KEY `idx_ofw_assistance_desk` (`deskOfficerId`),
  KEY `idx_ofw_assistance_action` (`actionType`, `status`),
  KEY `idx_ofw_assistance_date` (`assistanceDateTime`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ofw_assistance_history` (
  `id` VARCHAR(64) NOT NULL,
  `assistanceId` VARCHAR(64) NOT NULL,
  `previousStatus` VARCHAR(50) NULL DEFAULT NULL,
  `newStatus` VARCHAR(50) NOT NULL,
  `actionNote` TEXT NULL DEFAULT NULL,
  `changedByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `changedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_assistance_history_parent` (`assistanceId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 6. REFERRAL MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS `concern_categories` (
  `id` VARCHAR(64) NOT NULL,
  `categoryName` VARCHAR(150) NOT NULL,
  `slug` VARCHAR(150) NOT NULL,
  `description` TEXT NULL DEFAULT NULL,
  `defaultDivisionId` VARCHAR(64) NULL DEFAULT NULL,
  `defaultDivisionName` VARCHAR(100) NOT NULL,
  `defaultProgramId` VARCHAR(64) NULL DEFAULT NULL,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `sortOrder` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_concern_categories_name` (`categoryName`),
  UNIQUE KEY `uq_concern_categories_slug` (`slug`),
  KEY `idx_concern_categories_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `concern_category_focals` (
  `id` VARCHAR(64) NOT NULL,
  `concernCategoryId` VARCHAR(64) NOT NULL,
  `userId` VARCHAR(64) NOT NULL,
  `programId` VARCHAR(64) NULL DEFAULT NULL,
  `isPrimary` TINYINT(1) NOT NULL DEFAULT 1,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_concern_cat_focal` (`concernCategoryId`, `userId`),
  KEY `idx_concern_cat_focal_user` (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `referrals` (
  `id` VARCHAR(64) NOT NULL,
  `referenceNumber` VARCHAR(50) NOT NULL,
  `assistanceId` VARCHAR(64) NULL DEFAULT NULL,
  `programId` VARCHAR(64) NULL DEFAULT NULL,
  `concernCategoryId` VARCHAR(64) NULL DEFAULT NULL,
  `ofwRecordId` VARCHAR(64) NULL DEFAULT NULL,
  `ofwId` VARCHAR(50) NOT NULL,
  `ofwName` VARCHAR(150) NOT NULL,
  `ofwContact` VARCHAR(50) NOT NULL,
  `ofwEmail` VARCHAR(191) NULL DEFAULT NULL,
  `ofwMunicipalityCity` VARCHAR(100) NOT NULL,
  `concernCategory` VARCHAR(150) NOT NULL,
  `concern` TEXT NOT NULL,
  `dateSubmitted` DATETIME NOT NULL,
  `ohdosUserId` VARCHAR(64) NOT NULL,
  `ohdosName` VARCHAR(150) NOT NULL,
  `assignedDivision` VARCHAR(100) NOT NULL,
  `assignedDivisionId` VARCHAR(64) NULL DEFAULT NULL,
  `assignedDmwPersonnelId` VARCHAR(64) NULL DEFAULT NULL,
  `assignedDmwPersonnelName` VARCHAR(150) NULL DEFAULT NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'Submitted',
  `actionTaken` TEXT NULL DEFAULT NULL,
  `response` TEXT NULL DEFAULT NULL,
  `remarks` TEXT NULL DEFAULT NULL,
  `dateUpdated` DATETIME NOT NULL,
  `dateResolved` DATETIME NULL DEFAULT NULL,
  `documents` JSON NULL,
  `specialTrackingCode` VARCHAR(30) NOT NULL,
  `isFeedbackEligible` TINYINT(1) NOT NULL DEFAULT 0,
  `feedbackToken` VARCHAR(64) NULL DEFAULT NULL,
  `qualificationResult` VARCHAR(50) NULL DEFAULT NULL,
  `qualificationReason` TEXT NULL DEFAULT NULL,
  `qualificationDate` DATETIME NULL DEFAULT NULL,
  `assessedByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `assessedByName` VARCHAR(150) NULL DEFAULT NULL,
  `programStatus` VARCHAR(50) NULL DEFAULT NULL,
  `source` VARCHAR(30) NOT NULL DEFAULT 'OHDOS',
  `recordType` VARCHAR(30) NOT NULL DEFAULT 'Referral',
  `walkInId` VARCHAR(64) NULL DEFAULT NULL,
  `encodedByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `encodedByName` VARCHAR(150) NULL DEFAULT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_referrals_referenceNumber` (`referenceNumber`),
  KEY `idx_referrals_tracking` (`specialTrackingCode`),
  KEY `idx_referrals_ofwId` (`ofwId`),
  KEY `idx_referrals_ohdosUser` (`ohdosUserId`),
  KEY `idx_referrals_division_status` (`assignedDivision`, `status`),
  KEY `idx_referrals_personnel` (`assignedDmwPersonnelId`),
  KEY `idx_referrals_municipality` (`ofwMunicipalityCity`),
  KEY `idx_referrals_dateSubmitted` (`dateSubmitted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `referral_follow_ups` (
  `id` VARCHAR(64) NOT NULL,
  `referralId` VARCHAR(64) NULL DEFAULT NULL,
  `walkInId` VARCHAR(64) NULL DEFAULT NULL,
  `referenceNumber` VARCHAR(50) NOT NULL,
  `senderName` VARCHAR(150) NOT NULL,
  `senderRole` ENUM('OFW', 'PACD', 'DMW Personnel', 'OHDOS') NOT NULL,
  `message` TEXT NOT NULL,
  `contactNumber` VARCHAR(50) NULL DEFAULT NULL,
  `email` VARCHAR(191) NULL DEFAULT NULL,
  `documents` JSON NULL,
  `status` VARCHAR(50) NOT NULL DEFAULT 'Pending',
  `response` TEXT NULL DEFAULT NULL,
  `respondedByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `respondedByName` VARCHAR(150) NULL DEFAULT NULL,
  `dateSubmitted` DATETIME NOT NULL,
  `dateResponded` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_referral_followups_ref` (`referralId`),
  KEY `idx_referral_followups_walkin` (`walkInId`),
  KEY `idx_referral_followups_refnum` (`referenceNumber`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `referral_status_history` (
  `id` VARCHAR(64) NOT NULL,
  `referralId` VARCHAR(64) NOT NULL,
  `previousStatus` VARCHAR(50) NULL DEFAULT NULL,
  `newStatus` VARCHAR(50) NOT NULL,
  `actionTaken` TEXT NULL DEFAULT NULL,
  `response` TEXT NULL DEFAULT NULL,
  `remarks` TEXT NULL DEFAULT NULL,
  `changedByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `changedByName` VARCHAR(150) NULL DEFAULT NULL,
  `changedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_referral_status_history_ref` (`referralId`),
  KEY `idx_referral_status_history_date` (`changedAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 7. ENDORSEMENT MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS `authorized_signatories` (
  `id` VARCHAR(64) NOT NULL,
  `userId` VARCHAR(64) NULL DEFAULT NULL,
  `name` VARCHAR(150) NOT NULL,
  `position` VARCHAR(150) NOT NULL,
  `divisionOffice` VARCHAR(150) NOT NULL,
  `signatureImagePath` VARCHAR(255) NULL DEFAULT NULL,
  `isDefault` TINYINT(1) NOT NULL DEFAULT 0,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `dateCreated` DATETIME NULL DEFAULT NULL,
  `dateUpdated` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_signatories_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ohdo_signatories` (
  `id` VARCHAR(64) NOT NULL,
  `ohdoLocationId` VARCHAR(64) NULL DEFAULT NULL,
  `userId` VARCHAR(64) NULL DEFAULT NULL,
  `name` VARCHAR(150) NOT NULL,
  `position` VARCHAR(150) NOT NULL,
  `office` VARCHAR(150) NULL DEFAULT NULL,
  `isDefault` TINYINT(1) NOT NULL DEFAULT 0,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `createdByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ohdo_signatories_loc` (`ohdoLocationId`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `agency_endorsements` (
  `id` VARCHAR(64) NOT NULL,
  `endorsementNumber` VARCHAR(64) NOT NULL,
  `parentRecordType` ENUM('Direct OFW', 'Referral', 'Walk-in', 'Assistance') NOT NULL DEFAULT 'Direct OFW',
  `parentRecordId` VARCHAR(64) NULL DEFAULT NULL,
  `parentReferenceNumber` VARCHAR(64) NULL DEFAULT NULL,
  `referralId` VARCHAR(64) NULL DEFAULT NULL,
  `assistanceId` VARCHAR(64) NULL DEFAULT NULL,
  `walkInId` VARCHAR(64) NULL DEFAULT NULL,
  `ofwRecordId` VARCHAR(64) NULL DEFAULT NULL,
  `ofwId` VARCHAR(50) NOT NULL,
  `ofwName` VARCHAR(150) NOT NULL,
  `ofwContact` VARCHAR(50) NOT NULL,
  `ofwEmail` VARCHAR(191) NULL DEFAULT NULL,
  `ofwMunicipalityCity` VARCHAR(100) NULL DEFAULT NULL,
  `programId` VARCHAR(64) NULL DEFAULT NULL,
  `agencyId` VARCHAR(64) NOT NULL,
  `reasonForEndorsement` TEXT NOT NULL,
  `serviceRequested` TEXT NOT NULL,
  `endorsementDate` DATETIME NOT NULL,
  `endorsedByUserId` VARCHAR(64) NOT NULL,
  `endorsedByName` VARCHAR(150) NOT NULL,
  `endorsedByUserRole` VARCHAR(50) NOT NULL,
  `endorsedByUserPosition` VARCHAR(150) NULL DEFAULT NULL,
  `endorsementRemarks` TEXT NULL DEFAULT NULL,
  `status` ENUM('Endorsed', 'Acknowledged', 'Under Agency Processing', 'Action Taken', 'Completed', 'Declined', 'Withdrawn', 'Closed') NOT NULL DEFAULT 'Endorsed',
  `agencyResponse` TEXT NULL DEFAULT NULL,
  `agencyResponseDate` DATETIME NULL DEFAULT NULL,
  `agencyActionTaken` TEXT NULL DEFAULT NULL,
  `agencyHandledBy` VARCHAR(150) NULL DEFAULT NULL,
  `finalOutcome` TEXT NULL DEFAULT NULL,
  `dateClosed` DATETIME NULL DEFAULT NULL,
  `signatoryId` VARCHAR(64) NULL DEFAULT NULL,
  `ohdoSignatoryId` VARCHAR(64) NULL DEFAULT NULL,
  `signatoryNameSnapshot` VARCHAR(150) NULL DEFAULT NULL,
  `signatoryPositionSnapshot` VARCHAR(150) NULL DEFAULT NULL,
  `signatoryOfficeSnapshot` VARCHAR(150) NULL DEFAULT NULL,
  `ohdoLocationId` VARCHAR(64) NULL DEFAULT NULL,
  `currentLetterNumber` VARCHAR(64) NULL DEFAULT NULL,
  `updatedByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_endorsement_number` (`endorsementNumber`),
  KEY `idx_endorsements_ofwId` (`ofwId`),
  KEY `idx_endorsements_agency` (`agencyId`),
  KEY `idx_endorsements_status` (`status`),
  KEY `idx_endorsements_user` (`endorsedByUserId`),
  KEY `idx_endorsements_date` (`endorsementDate`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `endorsement_letters` (
  `id` VARCHAR(64) NOT NULL,
  `letterNumber` VARCHAR(64) NOT NULL,
  `endorsementId` VARCHAR(64) NOT NULL,
  `version` INT NOT NULL DEFAULT 1,
  `letterDate` DATE NOT NULL,
  `agencyNameSnapshot` VARCHAR(200) NOT NULL,
  `agencyAddressSnapshot` TEXT NULL DEFAULT NULL,
  `agencyContactPersonSnapshot` VARCHAR(150) NULL DEFAULT NULL,
  `ofwNameSnapshot` VARCHAR(150) NOT NULL,
  `signatoryId` VARCHAR(64) NULL DEFAULT NULL,
  `signatoryNameSnapshot` VARCHAR(150) NOT NULL,
  `signatoryPositionSnapshot` VARCHAR(150) NOT NULL,
  `signatoryOfficeSnapshot` VARCHAR(150) NULL DEFAULT NULL,
  `regionalOfficeNameSnapshot` VARCHAR(200) NOT NULL,
  `reasonForEndorsement` TEXT NOT NULL,
  `serviceRequested` TEXT NOT NULL,
  `remarks` TEXT NULL DEFAULT NULL,
  `generatedByUserId` VARCHAR(64) NOT NULL,
  `generatedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_endorsement_letter_number` (`letterNumber`),
  KEY `idx_endorsement_letters_parent` (`endorsementId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `endorsement_follow_ups` (
  `id` VARCHAR(64) NOT NULL,
  `endorsementId` VARCHAR(64) NOT NULL,
  `followUpDate` DATETIME NOT NULL,
  `note` TEXT NOT NULL,
  `status` VARCHAR(50) NOT NULL,
  `updatedByUserId` VARCHAR(64) NOT NULL,
  `updatedByName` VARCHAR(150) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_endorsement_followups_parent` (`endorsementId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `endorsement_status_history` (
  `id` VARCHAR(64) NOT NULL,
  `endorsementId` VARCHAR(64) NOT NULL,
  `previousStatus` VARCHAR(50) NULL DEFAULT NULL,
  `newStatus` VARCHAR(50) NOT NULL,
  `note` TEXT NULL DEFAULT NULL,
  `changedByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `changedAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_endorsement_history_parent` (`endorsementId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 8. WALK-IN MANAGEMENT (PACD)
-- ============================================================================

CREATE TABLE IF NOT EXISTS `walk_ins` (
  `id` VARCHAR(64) NOT NULL,
  `queueNumber` INT NOT NULL,
  `ticketNumber` VARCHAR(64) NOT NULL,
  `trackingCode` VARCHAR(30) NOT NULL,
  `ofwRecordId` VARCHAR(64) NULL DEFAULT NULL,
  `ofwId` VARCHAR(50) NOT NULL,
  `clientName` VARCHAR(150) NOT NULL,
  `contactNumber` VARCHAR(50) NOT NULL,
  `email` VARCHAR(191) NULL DEFAULT NULL,
  `address` TEXT NULL DEFAULT NULL,
  `municipalityCity` VARCHAR(100) NULL DEFAULT NULL,
  `passportNumber` VARCHAR(50) NULL DEFAULT NULL,
  `countryOfEmployment` VARCHAR(100) NULL DEFAULT NULL,
  `agencyOrEmployer` VARCHAR(200) NULL DEFAULT NULL,
  `ofwCategory` VARCHAR(100) NULL DEFAULT NULL,
  `programId` VARCHAR(64) NOT NULL,
  `concernCategoryId` VARCHAR(64) NULL DEFAULT NULL,
  `concernCategory` VARCHAR(150) NOT NULL,
  `concernDescription` TEXT NOT NULL,
  `additionalRemarks` TEXT NULL DEFAULT NULL,
  `encodedByUserId` VARCHAR(64) NOT NULL,
  `encodedByName` VARCHAR(150) NOT NULL,
  `assignedFocalId` VARCHAR(64) NULL DEFAULT NULL,
  `assignedFocalName` VARCHAR(150) NULL DEFAULT NULL,
  `assignedDivision` VARCHAR(100) NULL DEFAULT NULL,
  `status` ENUM('Waiting', 'Referred', 'Under Review', 'Action Taken', 'Completed', 'Cancelled') NOT NULL DEFAULT 'Waiting',
  `qualificationResult` VARCHAR(50) NULL DEFAULT NULL,
  `qualificationReason` TEXT NULL DEFAULT NULL,
  `qualificationDate` DATETIME NULL DEFAULT NULL,
  `assessedByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `programStatus` VARCHAR(50) NULL DEFAULT NULL,
  `source` VARCHAR(30) NOT NULL DEFAULT 'PACD',
  `recordType` VARCHAR(30) NOT NULL DEFAULT 'Walk-in',
  `referralId` VARCHAR(64) NULL DEFAULT NULL,
  `arrivalTime` DATETIME NOT NULL,
  `referredTime` DATETIME NULL DEFAULT NULL,
  `completedTime` DATETIME NULL DEFAULT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_walk_ins_ticket` (`ticketNumber`),
  KEY `idx_walk_ins_tracking` (`trackingCode`),
  KEY `idx_walk_ins_ofwId` (`ofwId`),
  KEY `idx_walk_ins_status` (`status`),
  KEY `idx_walk_ins_arrival` (`arrivalTime`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `program_pending_clients` (
  `id` VARCHAR(64) NOT NULL,
  `ofwId` VARCHAR(50) NOT NULL,
  `ofwName` VARCHAR(150) NOT NULL,
  `ofwContact` VARCHAR(50) NOT NULL,
  `programId` VARCHAR(64) NOT NULL,
  `sourceType` VARCHAR(50) NOT NULL,
  `sourceRecordId` VARCHAR(64) NOT NULL,
  `sourceReferenceNumber` VARCHAR(64) NOT NULL,
  `assessmentStatus` ENUM('For Assessment', 'Assessment Completed') NOT NULL DEFAULT 'For Assessment',
  `qualificationStatus` VARCHAR(50) NOT NULL,
  `pendingStatus` VARCHAR(50) NOT NULL,
  `reasonForPending` TEXT NULL DEFAULT NULL,
  `assessmentRemarks` TEXT NULL DEFAULT NULL,
  `priority` ENUM('Normal', 'High', 'Urgent') NOT NULL DEFAULT 'Normal',
  `dateAssessed` DATETIME NULL DEFAULT NULL,
  `dateAddedToPending` DATETIME NOT NULL,
  `contactAttempts` INT NOT NULL DEFAULT 0,
  `nextFollowUpDate` DATE NULL DEFAULT NULL,
  `assignedFocalId` VARCHAR(64) NULL DEFAULT NULL,
  `createdByUserId` VARCHAR(64) NOT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_pending_clients_ofw` (`ofwId`),
  KEY `idx_pending_clients_program` (`programId`, `pendingStatus`),
  KEY `idx_pending_clients_focal` (`assignedFocalId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `pending_client_contact_history` (
  `id` VARCHAR(64) NOT NULL,
  `pendingClientId` VARCHAR(64) NOT NULL,
  `contactDate` DATETIME NOT NULL,
  `method` VARCHAR(50) NOT NULL,
  `result` VARCHAR(100) NOT NULL,
  `remarks` TEXT NULL DEFAULT NULL,
  `contactPerson` VARCHAR(150) NOT NULL,
  `nextFollowUpDate` DATE NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_pending_contact_parent` (`pendingClientId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 9. PROGRAM AND PROGRAM FOCAL MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS `approved_programs` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `acronym` VARCHAR(50) NOT NULL DEFAULT '—',
  `program_focal_id` VARCHAR(64) NULL DEFAULT NULL,
  `shortDescription` TEXT NULL DEFAULT NULL,
  `fullDescription` LONGTEXT NULL,
  `description` LONGTEXT NULL,
  `targetBeneficiaries` TEXT NULL DEFAULT NULL,
  `eligibility` TEXT NULL DEFAULT NULL,
  `basicRequirementsText` LONGTEXT NULL,
  `requirements` JSON NULL,
  `servicesProvided` LONGTEXT NULL,
  `benefits` JSON NULL,
  `howToApply` TEXT NULL DEFAULT NULL,
  `contactInfo` VARCHAR(255) NULL DEFAULT NULL,
  `contactDivision` VARCHAR(100) NULL DEFAULT NULL,
  `divisionId` VARCHAR(64) NULL DEFAULT NULL,
  `keywords` JSON NULL,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `lastUpdated` DATE NULL DEFAULT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_approved_programs_status` (`status`),
  KEY `idx_approved_programs_division` (`contactDivision`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `approved_program_focals` (
  `id` VARCHAR(64) NOT NULL,
  `program_id` VARCHAR(64) NOT NULL,
  `user_id` VARCHAR(64) NOT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_program_focal_pair` (`program_id`, `user_id`),
  KEY `idx_apf_program_id` (`program_id`),
  KEY `idx_apf_user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `program_requirements` (
  `id` VARCHAR(64) NOT NULL,
  `programId` VARCHAR(64) NOT NULL,
  `requirementTitle` VARCHAR(255) NOT NULL,
  `requirementDetails` TEXT NULL DEFAULT NULL,
  `isMandatory` TINYINT(1) NOT NULL DEFAULT 1,
  `sortOrder` INT NOT NULL DEFAULT 0,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_program_requirements_prog` (`programId`, `sortOrder`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 10. AGENCY MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS `agencies` (
  `id` VARCHAR(64) NOT NULL,
  `agencyName` VARCHAR(191) NOT NULL,
  `acronym` VARCHAR(50) NULL DEFAULT NULL,
  `agencyType` VARCHAR(100) NOT NULL,
  `officeUnit` VARCHAR(200) NULL DEFAULT NULL,
  `address` TEXT NOT NULL,
  `contactPerson` VARCHAR(150) NULL DEFAULT NULL,
  `contactPosition` VARCHAR(150) NULL DEFAULT NULL,
  `contactNumber` VARCHAR(100) NULL DEFAULT NULL,
  `emailAddress` VARCHAR(191) NULL DEFAULT NULL,
  `servicesProvided` TEXT NULL DEFAULT NULL,
  `remarks` TEXT NULL DEFAULT NULL,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `createdByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_agencies_name` (`agencyName`),
  KEY `idx_agencies_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 11. LOCATION MANAGEMENT (Province -> Municipality/City -> Barangay)
-- ============================================================================

CREATE TABLE IF NOT EXISTS `provinces` (
  `id` VARCHAR(64) NOT NULL,
  `provinceName` VARCHAR(150) NOT NULL,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_provinces_name` (`provinceName`),
  KEY `idx_provinces_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `municipalities` (
  `id` VARCHAR(64) NOT NULL,
  `provinceId` VARCHAR(64) NOT NULL,
  `municipalityName` VARCHAR(125) NOT NULL,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_municipalities_prov_name` (`provinceId`, `municipalityName`),
  UNIQUE KEY `uq_municipalities_id_prov` (`id`, `provinceId`),
  KEY `idx_municipalities_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `barangays` (
  `id` VARCHAR(64) NOT NULL,
  `municipalityId` VARCHAR(64) NOT NULL,
  `barangayName` VARCHAR(125) NOT NULL,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_barangays_mun_name` (`municipalityId`, `barangayName`),
  KEY `idx_barangays_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `ohdos_locations` (
  `id` VARCHAR(64) NOT NULL,
  `provinceId` VARCHAR(64) NULL DEFAULT NULL,
  `municipalityId` VARCHAR(64) NULL DEFAULT NULL,
  `province` VARCHAR(100) NOT NULL,
  `municipalityCity` VARCHAR(100) NOT NULL,
  `locationName` VARCHAR(150) NOT NULL,
  `officeHall` VARCHAR(50) NOT NULL,
  `deskOfficer` VARCHAR(150) NULL DEFAULT NULL,
  `operatingHours` VARCHAR(100) NULL DEFAULT NULL,
  `address` TEXT NULL DEFAULT NULL,
  `contactNumber` VARCHAR(50) NULL DEFAULT NULL,
  `officialEmail` VARCHAR(191) NULL DEFAULT NULL,
  `notes` TEXT NULL DEFAULT NULL,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_ohdos_locations_status` (`status`),
  KEY `idx_ohdos_locations_prov_mun` (`province`(95), `municipalityCity`(95)),
  KEY `idx_ohdos_locations_fk_pair` (`municipalityId`, `provinceId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 12. CALENDAR MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS `activities` (
  `id` VARCHAR(64) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `activityType` VARCHAR(150) NOT NULL,
  `startDate` DATE NOT NULL,
  `endDate` DATE NULL DEFAULT NULL,
  `startTime` TIME NULL DEFAULT NULL,
  `endTime` TIME NULL DEFAULT NULL,
  `venue` VARCHAR(255) NOT NULL,
  `description` TEXT NOT NULL,
  `organizingOffice` VARCHAR(200) NOT NULL,
  `contactInfo` VARCHAR(255) NULL DEFAULT NULL,
  `registrationInfo` TEXT NULL DEFAULT NULL,
  `targetAudience` VARCHAR(255) NULL DEFAULT NULL,
  `status` ENUM('Published', 'Draft', 'Cancelled') NOT NULL DEFAULT 'Draft',
  `createdByUserId` VARCHAR(64) NOT NULL,
  `createdByName` VARCHAR(150) NOT NULL,
  `createdByUserRole` VARCHAR(50) NOT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_activities_status_date` (`status`, `startDate`),
  KEY `idx_activities_creator` (`createdByUserId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 13. FAQ MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS `faq_categories` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `description` TEXT NULL DEFAULT NULL,
  `displayOrder` INT NOT NULL DEFAULT 0,
  `status` ENUM('Active', 'Inactive') NOT NULL DEFAULT 'Active',
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_faq_categories_name` (`name`),
  KEY `idx_faq_categories_order` (`displayOrder`, `status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `faqs` (
  `id` VARCHAR(64) NOT NULL,
  `categoryId` VARCHAR(64) NOT NULL,
  `question` TEXT NOT NULL,
  `answer` LONGTEXT NOT NULL,
  `displayOrder` INT NOT NULL DEFAULT 0,
  `status` ENUM('Published', 'Draft', 'Archived') NOT NULL DEFAULT 'Draft',
  `createdByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_faqs_cat_status_order` (`categoryId`, `status`, `displayOrder`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 14. PUBLIC REQUEST TRACKING AND FEEDBACK
-- ============================================================================

CREATE TABLE IF NOT EXISTS `assistance_requests` (
  `id` VARCHAR(64) NOT NULL,
  `name` VARCHAR(150) NOT NULL,
  `contactNumber` VARCHAR(50) NOT NULL,
  `email` VARCHAR(191) NULL DEFAULT NULL,
  `municipalityCity` VARCHAR(100) NOT NULL,
  `preferredOffice` VARCHAR(150) NULL DEFAULT NULL,
  `inquirySummary` TEXT NOT NULL,
  `dateSubmitted` DATETIME NOT NULL,
  `status` ENUM('Pending Review', 'Converted to Referral', 'Contacted') NOT NULL DEFAULT 'Pending Review',
  `convertedReferralId` VARCHAR(64) NULL DEFAULT NULL,
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_assistance_requests_status` (`status`),
  KEY `idx_assistance_requests_ref` (`convertedReferralId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `feedbacks` (
  `id` VARCHAR(64) NOT NULL,
  `ofwId` VARCHAR(50) NULL DEFAULT NULL,
  `requestType` ENUM('Referral', 'Walk-in', 'Assistance') NOT NULL DEFAULT 'Referral',
  `referralId` VARCHAR(64) NULL DEFAULT NULL,
  `walkInId` VARCHAR(64) NULL DEFAULT NULL,
  `assistanceId` VARCHAR(64) NULL DEFAULT NULL,
  `referenceNumber` VARCHAR(64) NOT NULL,
  `programId` VARCHAR(64) NULL DEFAULT NULL,
  `ofwName` VARCHAR(150) NOT NULL,
  `satisfactionRating` TINYINT NOT NULL,
  `overallRating` VARCHAR(50) NOT NULL,
  `whatTheyAppreciated` TEXT NULL DEFAULT NULL,
  `whatCanBeImproved` TEXT NULL DEFAULT NULL,
  `comments` TEXT NULL DEFAULT NULL,
  `suggestions` TEXT NULL DEFAULT NULL,
  `dateSubmitted` DATETIME NOT NULL,
  `status` VARCHAR(50) NULL DEFAULT 'Submitted',
  `created_at` DATETIME NULL DEFAULT NULL,
  `updated_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_feedbacks_reference` (`referenceNumber`),
  KEY `idx_feedbacks_referral` (`referralId`),
  KEY `idx_feedbacks_date` (`dateSubmitted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `email_notifications` (
  `id` VARCHAR(64) NOT NULL,
  `referralId` VARCHAR(64) NULL DEFAULT NULL,
  `referenceNumber` VARCHAR(64) NOT NULL,
  `recipientEmail` VARCHAR(191) NULL DEFAULT NULL,
  `recipientName` VARCHAR(150) NOT NULL,
  `subject` VARCHAR(255) NOT NULL,
  `body` TEXT NOT NULL,
  `status` ENUM('Delivered', 'Pending', 'Pending Mail Config', 'Skipped', 'Failed') NOT NULL DEFAULT 'Pending',
  `feedbackUrl` VARCHAR(500) NULL DEFAULT NULL,
  `feedbackToken` VARCHAR(64) NULL DEFAULT NULL,
  `dateSent` DATETIME NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_email_notifications_ref` (`referenceNumber`),
  KEY `idx_email_notifications_referralId` (`referralId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 15. DOCUMENT MANAGEMENT
-- ============================================================================

CREATE TABLE IF NOT EXISTS `document_categories` (
  `id` VARCHAR(64) NOT NULL,
  `categoryCode` VARCHAR(50) NOT NULL,
  `categoryName` VARCHAR(150) NOT NULL,
  `description` TEXT NULL DEFAULT NULL,
  `isActive` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` DATETIME NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_doc_categories_code` (`categoryCode`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `documents` (
  `id` VARCHAR(64) NOT NULL,
  `documentCategoryId` VARCHAR(64) NULL DEFAULT NULL,
  `entityType` ENUM('Referral', 'Endorsement', 'Assistance', 'Walk-in', 'OFW', 'Follow-up') NOT NULL DEFAULT 'Referral',
  `entityId` VARCHAR(64) NULL DEFAULT NULL,
  `referralId` VARCHAR(64) NULL DEFAULT NULL,
  `endorsementId` VARCHAR(64) NULL DEFAULT NULL,
  `assistanceId` VARCHAR(64) NULL DEFAULT NULL,
  `walkInId` VARCHAR(64) NULL DEFAULT NULL,
  `ofwRecordId` VARCHAR(64) NULL DEFAULT NULL,
  `followUpId` VARCHAR(64) NULL DEFAULT NULL,
  `fileName` VARCHAR(255) NOT NULL,
  `storedName` VARCHAR(191) NOT NULL,
  `mimeType` VARCHAR(120) NOT NULL,
  `fileSizeBytes` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `storagePath` VARCHAR(255) NOT NULL,
  `fileUrl` VARCHAR(500) NULL DEFAULT NULL,
  `isPrivate` TINYINT(1) NOT NULL DEFAULT 1,
  `uploadedByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `uploadDate` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_documents_storedName` (`storedName`),
  KEY `idx_documents_entity` (`entityType`, `entityId`),
  KEY `idx_documents_referral` (`referralId`),
  KEY `idx_documents_endorsement` (`endorsementId`),
  KEY `idx_documents_assistance` (`assistanceId`),
  KEY `idx_documents_ofw` (`ofwRecordId`),
  KEY `idx_documents_followup` (`followUpId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `document_access_permissions` (
  `id` VARCHAR(64) NOT NULL,
  `documentId` VARCHAR(64) NOT NULL,
  `roleId` VARCHAR(64) NULL DEFAULT NULL,
  `userId` VARCHAR(64) NULL DEFAULT NULL,
  `canView` TINYINT(1) NOT NULL DEFAULT 1,
  `canDownload` TINYINT(1) NOT NULL DEFAULT 1,
  `grantedByUserId` VARCHAR(64) NULL DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_doc_access_doc` (`documentId`),
  KEY `idx_doc_access_role` (`roleId`),
  KEY `idx_doc_access_user` (`userId`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 16. AUDIT LOGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS `audit_logs` (
  `id` VARCHAR(64) NOT NULL,
  `userId` VARCHAR(64) NULL DEFAULT NULL,
  `username` VARCHAR(100) NULL DEFAULT NULL,
  `userRole` VARCHAR(50) NULL DEFAULT NULL,
  `action` VARCHAR(100) NOT NULL,
  `module` VARCHAR(100) NOT NULL,
  `recordType` VARCHAR(64) NULL DEFAULT NULL,
  `recordId` VARCHAR(64) NULL DEFAULT NULL,
  `referenceNumber` VARCHAR(64) NULL DEFAULT NULL,
  `oldValues` JSON NULL,
  `newValues` JSON NULL,
  `ipAddress` VARCHAR(45) NULL DEFAULT NULL,
  `userAgent` VARCHAR(255) NULL DEFAULT NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_logs_user` (`userId`),
  KEY `idx_audit_logs_module_record` (`module`, `recordId`),
  KEY `idx_audit_logs_created` (`createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `user_activity_logs` (
  `id` VARCHAR(64) NOT NULL,
  `userId` VARCHAR(64) NULL DEFAULT NULL,
  `username` VARCHAR(100) NULL DEFAULT NULL,
  `eventType` ENUM('LOGIN_SUCCESS', 'LOGIN_FAILED', 'LOGOUT', 'PASSWORD_CHANGED', 'PROFILE_UPDATED', 'PERMISSION_DENIED') NOT NULL,
  `ipAddress` VARCHAR(45) NULL DEFAULT NULL,
  `userAgent` VARCHAR(255) NULL DEFAULT NULL,
  `details` TEXT NULL DEFAULT NULL,
  `createdAt` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_user_activity_user` (`userId`),
  KEY `idx_user_activity_event` (`eventType`, `createdAt`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================================
-- 17. REQUIRED FOREIGN KEYS AND INDEXES
--     (Safeguards historical transactions using RESTRICT or SET NULL)
-- ============================================================================

-- Core & RBAC Relationships
ALTER TABLE `system_settings`
  ADD CONSTRAINT `fk_settings_updated_by` FOREIGN KEY (`updatedByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `role_permissions`
  ADD CONSTRAINT `fk_rp_role` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_rp_permission` FOREIGN KEY (`permissionId`) REFERENCES `permissions`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `users`
  ADD CONSTRAINT `fk_users_role` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_users_division` FOREIGN KEY (`divisionId`) REFERENCES `divisions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_users_position` FOREIGN KEY (`positionId`) REFERENCES `positions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_users_ohdo_location` FOREIGN KEY (`ohdoLocationId`) REFERENCES `ohdos_locations`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_users_province` FOREIGN KEY (`provinceId`) REFERENCES `provinces`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_users_municipality` FOREIGN KEY (`municipalityId`) REFERENCES `municipalities`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `user_roles`
  ADD CONSTRAINT `fk_user_roles_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_user_roles_role` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_user_roles_assigned_by` FOREIGN KEY (`assignedByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Location Hierarchy Relationships (Province -> Municipality/City -> Barangay)
ALTER TABLE `municipalities`
  ADD CONSTRAINT `fk_municipalities_province` FOREIGN KEY (`provinceId`) REFERENCES `provinces`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `barangays`
  ADD CONSTRAINT `fk_barangays_municipality` FOREIGN KEY (`municipalityId`) REFERENCES `municipalities`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `ohdos_locations`
  ADD CONSTRAINT `fk_ohdos_loc_province` FOREIGN KEY (`provinceId`) REFERENCES `provinces`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ohdos_loc_mun_prov` FOREIGN KEY (`municipalityId`, `provinceId`) REFERENCES `municipalities`(`id`, `provinceId`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- OFW & Location Protection (Restricts deleting locations referenced by OFWs)
ALTER TABLE `ofws`
  ADD CONSTRAINT `fk_ofws_province` FOREIGN KEY (`provinceId`) REFERENCES `provinces`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ofws_mun_prov` FOREIGN KEY (`municipalityId`, `provinceId`) REFERENCES `municipalities`(`id`, `provinceId`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ofws_barangay` FOREIGN KEY (`barangayId`) REFERENCES `barangays`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ofws_registered_by` FOREIGN KEY (`registeredByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `ofw_duplicate_audits`
  ADD CONSTRAINT `fk_ofw_dup_survivor` FOREIGN KEY (`survivorOfwId`) REFERENCES `ofws`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ofw_dup_actor` FOREIGN KEY (`performedByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `ofw_flagged_reviews`
  ADD CONSTRAINT `fk_ofw_flag_ofw` FOREIGN KEY (`ofwId`) REFERENCES `ofws`(`ofwId`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ofw_flag_resolver` FOREIGN KEY (`resolvedByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Programs & Program Focals
ALTER TABLE `approved_programs`
  ADD CONSTRAINT `fk_approved_programs_focal` FOREIGN KEY (`program_focal_id`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_approved_programs_division` FOREIGN KEY (`divisionId`) REFERENCES `divisions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `approved_program_focals`
  ADD CONSTRAINT `fk_apf_program` FOREIGN KEY (`program_id`) REFERENCES `approved_programs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_apf_user` FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `program_requirements`
  ADD CONSTRAINT `fk_prog_req_program` FOREIGN KEY (`programId`) REFERENCES `approved_programs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- Concern Categories & Focal Routing
ALTER TABLE `concern_categories`
  ADD CONSTRAINT `fk_cc_division` FOREIGN KEY (`defaultDivisionId`) REFERENCES `divisions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_cc_program` FOREIGN KEY (`defaultProgramId`) REFERENCES `approved_programs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `concern_category_focals`
  ADD CONSTRAINT `fk_ccf_category` FOREIGN KEY (`concernCategoryId`) REFERENCES `concern_categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ccf_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ccf_program` FOREIGN KEY (`programId`) REFERENCES `approved_programs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- OFW Assistance Relationships
ALTER TABLE `ofw_assistance`
  ADD CONSTRAINT `fk_assist_ofw_rec` FOREIGN KEY (`ofwRecordId`) REFERENCES `ofws`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_assist_ofw_code` FOREIGN KEY (`ofwId`) REFERENCES `ofws`(`ofwId`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_assist_ohdo_loc` FOREIGN KEY (`ohdoLocationId`) REFERENCES `ohdos_locations`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_assist_officer` FOREIGN KEY (`deskOfficerId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_assist_category` FOREIGN KEY (`concernCategoryId`) REFERENCES `concern_categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_assist_program` FOREIGN KEY (`programId`) REFERENCES `approved_programs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_assist_agency` FOREIGN KEY (`agencyId`) REFERENCES `agencies`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `ofw_assistance_history`
  ADD CONSTRAINT `fk_assist_hist_parent` FOREIGN KEY (`assistanceId`) REFERENCES `ofw_assistance`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_assist_hist_user` FOREIGN KEY (`changedByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Referrals, Follow-Ups & Status History
ALTER TABLE `referrals`
  ADD CONSTRAINT `fk_ref_assistance` FOREIGN KEY (`assistanceId`) REFERENCES `ofw_assistance`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ref_program` FOREIGN KEY (`programId`) REFERENCES `approved_programs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ref_category` FOREIGN KEY (`concernCategoryId`) REFERENCES `concern_categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ref_ofw_rec` FOREIGN KEY (`ofwRecordId`) REFERENCES `ofws`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ref_ofw_code` FOREIGN KEY (`ofwId`) REFERENCES `ofws`(`ofwId`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ref_ohdos_user` FOREIGN KEY (`ohdosUserId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ref_division` FOREIGN KEY (`assignedDivisionId`) REFERENCES `divisions`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ref_personnel` FOREIGN KEY (`assignedDmwPersonnelId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ref_assessed_by` FOREIGN KEY (`assessedByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ref_encoded_by` FOREIGN KEY (`encodedByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `referral_follow_ups`
  ADD CONSTRAINT `fk_ref_followup_referral` FOREIGN KEY (`referralId`) REFERENCES `referrals`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ref_followup_walkin` FOREIGN KEY (`walkInId`) REFERENCES `walk_ins`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ref_followup_responder` FOREIGN KEY (`respondedByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `referral_status_history`
  ADD CONSTRAINT `fk_ref_history_referral` FOREIGN KEY (`referralId`) REFERENCES `referrals`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ref_history_user` FOREIGN KEY (`changedByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Agencies, Signatories & Endorsements
ALTER TABLE `agencies`
  ADD CONSTRAINT `fk_agencies_created_by` FOREIGN KEY (`createdByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `authorized_signatories`
  ADD CONSTRAINT `fk_auth_sig_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `ohdo_signatories`
  ADD CONSTRAINT `fk_ohdo_sig_loc` FOREIGN KEY (`ohdoLocationId`) REFERENCES `ohdos_locations`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ohdo_sig_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_ohdo_sig_creator` FOREIGN KEY (`createdByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `agency_endorsements`
  ADD CONSTRAINT `fk_end_referral` FOREIGN KEY (`referralId`) REFERENCES `referrals`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_end_assistance` FOREIGN KEY (`assistanceId`) REFERENCES `ofw_assistance`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_end_walkin` FOREIGN KEY (`walkInId`) REFERENCES `walk_ins`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_end_ofw_rec` FOREIGN KEY (`ofwRecordId`) REFERENCES `ofws`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_end_ofw_code` FOREIGN KEY (`ofwId`) REFERENCES `ofws`(`ofwId`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_end_program` FOREIGN KEY (`programId`) REFERENCES `approved_programs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_end_agency` FOREIGN KEY (`agencyId`) REFERENCES `agencies`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_end_endorsed_by` FOREIGN KEY (`endorsedByUserId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_end_signatory` FOREIGN KEY (`signatoryId`) REFERENCES `authorized_signatories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_end_ohdo_signatory` FOREIGN KEY (`ohdoSignatoryId`) REFERENCES `ohdo_signatories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_end_ohdo_location` FOREIGN KEY (`ohdoLocationId`) REFERENCES `ohdos_locations`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_end_updated_by` FOREIGN KEY (`updatedByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `endorsement_letters`
  ADD CONSTRAINT `fk_el_endorsement` FOREIGN KEY (`endorsementId`) REFERENCES `agency_endorsements`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_el_signatory` FOREIGN KEY (`signatoryId`) REFERENCES `authorized_signatories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_el_generated_by` FOREIGN KEY (`generatedByUserId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `endorsement_follow_ups`
  ADD CONSTRAINT `fk_efu_endorsement` FOREIGN KEY (`endorsementId`) REFERENCES `agency_endorsements`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_efu_user` FOREIGN KEY (`updatedByUserId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `endorsement_status_history`
  ADD CONSTRAINT `fk_esh_endorsement` FOREIGN KEY (`endorsementId`) REFERENCES `agency_endorsements`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_esh_user` FOREIGN KEY (`changedByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Walk-Ins & Pending Clients
ALTER TABLE `walk_ins`
  ADD CONSTRAINT `fk_walkin_ofw_rec` FOREIGN KEY (`ofwRecordId`) REFERENCES `ofws`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_walkin_ofw_code` FOREIGN KEY (`ofwId`) REFERENCES `ofws`(`ofwId`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_walkin_program` FOREIGN KEY (`programId`) REFERENCES `approved_programs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_walkin_category` FOREIGN KEY (`concernCategoryId`) REFERENCES `concern_categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_walkin_encoded_by` FOREIGN KEY (`encodedByUserId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_walkin_focal` FOREIGN KEY (`assignedFocalId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_walkin_assessed_by` FOREIGN KEY (`assessedByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_walkin_referral` FOREIGN KEY (`referralId`) REFERENCES `referrals`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `program_pending_clients`
  ADD CONSTRAINT `fk_pending_ofw` FOREIGN KEY (`ofwId`) REFERENCES `ofws`(`ofwId`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_pending_program` FOREIGN KEY (`programId`) REFERENCES `approved_programs`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_pending_focal` FOREIGN KEY (`assignedFocalId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_pending_creator` FOREIGN KEY (`createdByUserId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `pending_client_contact_history`
  ADD CONSTRAINT `fk_pending_contact_parent` FOREIGN KEY (`pendingClientId`) REFERENCES `program_pending_clients`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- Calendar & FAQs
ALTER TABLE `activities`
  ADD CONSTRAINT `fk_activities_creator` FOREIGN KEY (`createdByUserId`) REFERENCES `users`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE `faqs`
  ADD CONSTRAINT `fk_faqs_category` FOREIGN KEY (`categoryId`) REFERENCES `faq_categories`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_faqs_creator` FOREIGN KEY (`createdByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Tracking, Feedback & Notifications
ALTER TABLE `assistance_requests`
  ADD CONSTRAINT `fk_assist_req_referral` FOREIGN KEY (`convertedReferralId`) REFERENCES `referrals`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `feedbacks`
  ADD CONSTRAINT `fk_feedback_ofw` FOREIGN KEY (`ofwId`) REFERENCES `ofws`(`ofwId`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_feedback_referral` FOREIGN KEY (`referralId`) REFERENCES `referrals`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_feedback_walkin` FOREIGN KEY (`walkInId`) REFERENCES `walk_ins`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_feedback_assistance` FOREIGN KEY (`assistanceId`) REFERENCES `ofw_assistance`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_feedback_program` FOREIGN KEY (`programId`) REFERENCES `approved_programs`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `email_notifications`
  ADD CONSTRAINT `fk_notif_referral` FOREIGN KEY (`referralId`) REFERENCES `referrals`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Documents & Permissions
ALTER TABLE `documents`
  ADD CONSTRAINT `fk_doc_category` FOREIGN KEY (`documentCategoryId`) REFERENCES `document_categories`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_doc_referral` FOREIGN KEY (`referralId`) REFERENCES `referrals`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_doc_endorsement` FOREIGN KEY (`endorsementId`) REFERENCES `agency_endorsements`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_doc_assistance` FOREIGN KEY (`assistanceId`) REFERENCES `ofw_assistance`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_doc_walkin` FOREIGN KEY (`walkInId`) REFERENCES `walk_ins`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_doc_ofw_rec` FOREIGN KEY (`ofwRecordId`) REFERENCES `ofws`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_doc_followup` FOREIGN KEY (`followUpId`) REFERENCES `referral_follow_ups`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_doc_uploader` FOREIGN KEY (`uploadedByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `document_access_permissions`
  ADD CONSTRAINT `fk_dap_document` FOREIGN KEY (`documentId`) REFERENCES `documents`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_dap_role` FOREIGN KEY (`roleId`) REFERENCES `roles`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_dap_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_dap_granted_by` FOREIGN KEY (`grantedByUserId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- Audit Logs
ALTER TABLE `audit_logs`
  ADD CONSTRAINT `fk_audit_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE `user_activity_logs`
  ADD CONSTRAINT `fk_ual_user` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- ============================================================================
-- 18. ESSENTIAL DEFAULT CONFIGURATION DATA
--     (Only essential system configuration data; no test/demo/fake records)
-- ============================================================================

-- 18.1 Regional Office Info
INSERT IGNORE INTO `regional_office_info`
  (`id`, `officeName`, `address`, `contactNumber`, `emailAddress`, `googleMapsUrl`, `googleMapsEmbedUrl`, `created_at`, `updated_at`)
VALUES
  (
    'office-12',
    'DMW Region XII Regional Office',
    '3rd Floor, Prime Regional Center, Carpenter Hill, Koronadal City, South Cotabato, Philippines',
    '(083) 228-1234',
    'region12@dmw.gov.ph',
    'https://maps.google.com/?q=Prime+Regional+Center,+Carpenter+Hill,+Koronadal+City,+South+Cotabato',
    'https://maps.google.com/maps?q=Prime+Regional+Center,+Carpenter+Hill,+Koronadal+City,+South+Cotabato&t=&z=15&ie=UTF8&iwloc=&output=embed',
    NOW(),
    NOW()
  );

-- 18.2 Default System Settings
INSERT IGNORE INTO `system_settings`
  (`id`, `settingKey`, `settingValue`, `description`, `isPublic`, `created_at`, `updated_at`)
VALUES
  ('set-001', 'app_base_url', 'https://ims.dole12.com/', 'Official Production Base URL', 1, NOW(), NOW()),
  ('set-002', 'system_name', 'DMW Region XII Inquiry Management System (IMS)', 'Official System Title', 1, NOW(), NOW()),
  ('set-003', 'region_code', 'Region XII (SOCCSKSARGEN)', 'Assigned DMW Regional Jurisdiction', 1, NOW(), NOW()),
  ('set-004', 'timezone', 'Asia/Manila', 'Official System Timezone', 0, NOW(), NOW()),
  ('set-005', 'force_https', '1', 'Require HTTPS Transport for All Portal Requests', 0, NOW(), NOW());

-- 18.3 Canonical System Status Values
INSERT IGNORE INTO `system_statuses`
  (`id`, `module`, `statusCode`, `statusLabel`, `sortOrder`, `isActive`)
VALUES
  ('st-ref-01', 'referral', 'Submitted', 'Submitted', 1, 1),
  ('st-ref-02', 'referral', 'Assigned', 'Assigned', 2, 1),
  ('st-ref-03', 'referral', 'Under Review', 'Under Review', 3, 1),
  ('st-ref-04', 'referral', 'Action Taken', 'Action Taken', 4, 1),
  ('st-ref-05', 'referral', 'For Additional Information', 'For Additional Information', 5, 1),
  ('st-ref-06', 'referral', 'Resolved', 'Resolved', 6, 1),
  ('st-ast-01', 'assistance', 'Completed', 'Completed (Assisted Only)', 1, 1),
  ('st-ast-02', 'assistance', 'Referred', 'Referred to DMW Program', 2, 1),
  ('st-ast-03', 'assistance', 'Endorsed', 'Endorsed to Partner Agency', 3, 1),
  ('st-ast-04', 'assistance', 'Referred and Endorsed', 'Referred to DMW and Endorsed to Agency', 4, 1),
  ('st-end-01', 'endorsement', 'Endorsed', 'Endorsed', 1, 1),
  ('st-end-02', 'endorsement', 'Acknowledged', 'Acknowledged', 2, 1),
  ('st-end-03', 'endorsement', 'Under Agency Processing', 'Under Agency Processing', 3, 1),
  ('st-end-04', 'endorsement', 'Action Taken', 'Action Taken', 4, 1),
  ('st-end-05', 'endorsement', 'Completed', 'Completed', 5, 1),
  ('st-end-06', 'endorsement', 'Declined', 'Declined', 6, 1),
  ('st-end-07', 'endorsement', 'Withdrawn', 'Withdrawn', 7, 1),
  ('st-end-08', 'endorsement', 'Closed', 'Closed', 8, 1),
  ('st-wlk-01', 'walk_in', 'Waiting', 'Waiting', 1, 1),
  ('st-wlk-02', 'walk_in', 'Referred', 'Referred', 2, 1),
  ('st-wlk-03', 'walk_in', 'Under Review', 'Under Review', 3, 1),
  ('st-wlk-04', 'walk_in', 'Action Taken', 'Action Taken', 4, 1),
  ('st-wlk-05', 'walk_in', 'Completed', 'Completed', 5, 1),
  ('st-wlk-06', 'walk_in', 'Cancelled', 'Cancelled', 6, 1),
  ('st-act-01', 'activity', 'Published', 'Published', 1, 1),
  ('st-act-02', 'activity', 'Draft', 'Draft', 2, 1),
  ('st-act-03', 'activity', 'Cancelled', 'Cancelled', 3, 1),
  ('st-faq-01', 'faq', 'Published', 'Published', 1, 1),
  ('st-faq-02', 'faq', 'Draft', 'Draft', 2, 1),
  ('st-faq-03', 'faq', 'Archived', 'Archived', 3, 1);

-- 18.4 System Roles
INSERT IGNORE INTO `roles`
  (`id`, `roleName`, `description`, `isSystem`, `status`, `created_at`, `updated_at`)
VALUES
  ('role-admin', 'Administrator', 'Full system administration, user/role management, programs, agencies, locations, FAQs, and audit logs.', 1, 'Active', NOW(), NOW()),
  ('role-ohdos', 'OHDOS', 'Municipal/City/Provincial OFW Help Desk Officer encoding assistance, referrals, and endorsements within assigned coverage.', 1, 'Active', NOW(), NOW()),
  ('role-dmw', 'DMW Personnel', 'DMW Regional Office XII division officer and program focal handling assigned referrals, assessments, and updates.', 1, 'Active', NOW(), NOW()),
  ('role-pacd', 'PACD', 'Public Assistance and Complaints Desk officer managing walk-in registrations, queuing, and OFW intake.', 1, 'Active', NOW(), NOW());

-- 18.5 System Permissions
INSERT IGNORE INTO `permissions`
  (`id`, `permissionKey`, `module`, `description`, `created_at`)
VALUES
  ('perm-001', 'users.manage', 'users', 'Create, update, activate, and deactivate system users and roles', NOW()),
  ('perm-002', 'settings.manage', 'settings', 'Manage divisions, programs, agencies, signatories, locations, and regional office info', NOW()),
  ('perm-003', 'ofw.view', 'ofws', 'View registered OFWs within authorized coverage', NOW()),
  ('perm-004', 'ofw.manage', 'ofws', 'Register and update OFW records with duplicate checks', NOW()),
  ('perm-005', 'assistance.manage', 'assistance', 'Encode and manage OHDO OFW assistance interactions', NOW()),
  ('perm-006', 'referrals.create', 'referrals', 'Create official DMW program referrals routed by Concern Category', NOW()),
  ('perm-007', 'referrals.process', 'referrals', 'Update status, action taken, and official response on assigned referrals', NOW()),
  ('perm-008', 'endorsements.manage', 'endorsements', 'Create agency endorsements and generate endorsement letters', NOW()),
  ('perm-009', 'walkins.manage', 'walk_ins', 'Encode and manage PACD walk-in client queues', NOW()),
  ('perm-010', 'activities.manage', 'activities', 'Create, update, and publish Calendar of Activities entries', NOW()),
  ('perm-011', 'faqs.manage', 'faqs', 'Manage FAQ categories and published FAQ entries', NOW()),
  ('perm-012', 'documents.download', 'documents', 'Download authorized private supporting documents', NOW()),
  ('perm-013', 'audit.view', 'audit', 'View system audit trails and operational reports', NOW());

INSERT IGNORE INTO `role_permissions`
  (`id`, `roleId`, `permissionId`, `created_at`)
VALUES
  ('rp-adm-01', 'role-admin', 'perm-001', NOW()),
  ('rp-adm-02', 'role-admin', 'perm-002', NOW()),
  ('rp-adm-03', 'role-admin', 'perm-003', NOW()),
  ('rp-adm-04', 'role-admin', 'perm-004', NOW()),
  ('rp-adm-05', 'role-admin', 'perm-005', NOW()),
  ('rp-adm-06', 'role-admin', 'perm-006', NOW()),
  ('rp-adm-07', 'role-admin', 'perm-007', NOW()),
  ('rp-adm-08', 'role-admin', 'perm-008', NOW()),
  ('rp-adm-09', 'role-admin', 'perm-009', NOW()),
  ('rp-adm-10', 'role-admin', 'perm-010', NOW()),
  ('rp-adm-11', 'role-admin', 'perm-011', NOW()),
  ('rp-adm-12', 'role-admin', 'perm-012', NOW()),
  ('rp-adm-13', 'role-admin', 'perm-013', NOW()),
  ('rp-ohd-01', 'role-ohdos', 'perm-003', NOW()),
  ('rp-ohd-02', 'role-ohdos', 'perm-004', NOW()),
  ('rp-ohd-03', 'role-ohdos', 'perm-005', NOW()),
  ('rp-ohd-04', 'role-ohdos', 'perm-006', NOW()),
  ('rp-ohd-05', 'role-ohdos', 'perm-008', NOW()),
  ('rp-ohd-06', 'role-ohdos', 'perm-010', NOW()),
  ('rp-ohd-07', 'role-ohdos', 'perm-012', NOW()),
  ('rp-dmw-01', 'role-dmw', 'perm-003', NOW()),
  ('rp-dmw-02', 'role-dmw', 'perm-007', NOW()),
  ('rp-dmw-03', 'role-dmw', 'perm-008', NOW()),
  ('rp-dmw-04', 'role-dmw', 'perm-010', NOW()),
  ('rp-dmw-05', 'role-dmw', 'perm-012', NOW()),
  ('rp-dmw-06', 'role-dmw', 'perm-013', NOW()),
  ('rp-pcd-01', 'role-pacd', 'perm-003', NOW()),
  ('rp-pcd-02', 'role-pacd', 'perm-004', NOW()),
  ('rp-pcd-03', 'role-pacd', 'perm-009', NOW()),
  ('rp-pcd-04', 'role-pacd', 'perm-012', NOW());

-- 18.6 Divisions
INSERT IGNORE INTO `divisions`
  (`id`, `name`, `code`, `description`, `focalPerson`, `email`, `status`, `created_at`, `updated_at`)
VALUES
  ('div-001', 'Protection', 'PROT', 'Handles legal assistance, labor contract disputes, employer grievances, repatriation of distressed workers, and anti-illegal recruitment.', NULL, 'protection.r12@dmw.gov.ph', 'Active', NOW(), NOW()),
  ('div-002', 'Processing', 'PROC', 'Responsible for OFW document verification, employment contracts endorsement, Overseas Employment Certificate (OEC) advisories, and agency licensing monitoring.', NULL, 'processing.r12@dmw.gov.ph', 'Active', NOW(), NOW()),
  ('div-003', 'Welfare and Reintegration', 'WRS', 'Manages social welfare services, psycho-social counseling, livelihood starter packages, SPIMS teacher program, and family assistance.', NULL, 'welfare.r12@dmw.gov.ph', 'Active', NOW(), NOW());

-- 18.7 Standard Positions
INSERT IGNORE INTO `positions`
  (`id`, `title`, `code`, `roleScope`, `description`, `status`, `created_at`, `updated_at`)
VALUES
  ('pos-001', 'System Administrator', 'ADMIN', 'Administrator', 'Overall IMS system governance and security administrator.', 'Active', NOW(), NOW()),
  ('pos-002', 'OFW Help Desk Officer (OHDOS)', 'OHDOS', 'OHDOS', 'Designated LGU OFW Help Desk Officer.', 'Active', NOW(), NOW()),
  ('pos-003', 'DMW Program Focal / Case Officer', 'DMW-FOCAL', 'DMW Personnel', 'DMW Regional Office XII program focal and division action officer.', 'Active', NOW(), NOW()),
  ('pos-004', 'PACD Officer', 'PACD', 'PACD', 'Public Assistance and Complaints Desk intake officer.', 'Active', NOW(), NOW());

-- 18.8 Approved DMW Programs (SPIMS, BPBH, AKSYON, LDAP + Official DMW Region XII Services)
INSERT IGNORE INTO `approved_programs`
  (`id`, `name`, `acronym`, `program_focal_id`, `shortDescription`, `fullDescription`, `description`, `targetBeneficiaries`, `eligibility`, `basicRequirementsText`, `requirements`, `servicesProvided`, `benefits`, `howToApply`, `contactInfo`, `contactDivision`, `divisionId`, `keywords`, `status`, `lastUpdated`, `created_at`, `updated_at`)
VALUES
  (
    'prog-001',
    'Sa ‘Pinas, Ikaw ang Ma’am at Sir',
    'SPIMS',
    NULL,
    'An employment reintegration program providing licensed OFW teachers with permanent public school teaching items in DepEd.',
    'An employment reintegration program aimed at reversing the brain drain by providing licensed OFW teachers who passed the Licensure Examination for Teachers (LET) with permanent public school teaching items in the Department of Education (DepEd).',
    'An employment reintegration program aimed at reversing the brain drain by providing licensed OFW teachers who passed the Licensure Examination for Teachers (LET) with permanent public school teaching items in the Department of Education (DepEd).',
    'Filipino domestic workers or other OFWs who are certified passers of the Licensure Examination for Teachers (LET) with accumulated teaching experience or refresher requirements.',
    'Filipino domestic workers or other OFWs who are certified passers of the Licensure Examination for Teachers (LET) with accumulated teaching experience or refresher requirements.',
    'Valid Professional Regulation Commission (PRC) Teacher License ID\nProof of overseas employment (Passport with working visa / Contract)\nCertificate of Eligibility / Board Rating from PRC\nUpdated Personal Data Sheet (PDS)',
    JSON_ARRAY('Valid Professional Regulation Commission (PRC) Teacher License ID', 'Proof of overseas employment (Passport with working visa / Contract)', 'Certificate of Eligibility / Board Rating from PRC', 'Updated Personal Data Sheet (PDS)'),
    'Permanent Teacher I position in nearest DepEd public school division\nPhp 20,000 instructional and IT materials starter kit\nFree specialized online teaching pedagogical refresher course',
    JSON_ARRAY('Permanent Teacher I position in nearest DepEd public school division', 'Php 20,000 instructional and IT materials starter kit', 'Free specialized online teaching pedagogical refresher course'),
    'Submit an application through the DMW/DepEd SPIMS portal or coordinate directly with your nearest OHDOS desk or DMW Region XII Welfare and Reintegration Division.',
    'Welfare and Reintegration Division (welfare.r12@dmw.gov.ph)',
    'Welfare and Reintegration',
    'div-003',
    JSON_ARRAY('teacher', 'teachers', 'let', 'spims', 'deped', 'education', 'school', 'prc', 'pedagogy', 'reintegration'),
    'Active',
    CURDATE(),
    NOW(),
    NOW()
  ),
  (
    'prog-002',
    'Balik Pinay, Balik Hanapbuhay',
    'BPBH',
    NULL,
    'A livelihood intervention package tailored specifically for returning female OFWs, helping them establish sustainable home-based businesses.',
    'A livelihood intervention package tailored specifically for returning female OFWs, particularly domestic workers, who were displaced, distressed, or opted for voluntary return, helping them establish sustainable home-based businesses in Region XII.',
    'A livelihood intervention package tailored specifically for returning female OFWs, particularly domestic workers, who were displaced, distressed, or opted for voluntary return, helping them establish sustainable home-based businesses in Region XII.',
    'Returning women OFWs displaced or distressed from foreign employment who wish to establish local livelihood activities in Region XII.',
    'Returning women OFWs displaced or distressed from foreign employment who wish to establish local livelihood activities in Region XII.',
    'DMW / OWWA OFW membership verification / record\nBarangay Certificate of Indigency or proof of return/displacement\nValid government-issued identification card\nApproved Simple Business Plan (form provided by DMW)',
    JSON_ARRAY('DMW / OWWA OFW membership verification / record', 'Barangay Certificate of Indigency or proof of return/displacement', 'Valid government-issued identification card', 'Approved Simple Business Plan (form provided by DMW)'),
    'Livelihood assistance grant / starter business kit worth up to Php 20,000\nHands-on entrepreneurship and financial literacy training via TESDA/DTI\nMentorship and market linkage with local trade fairs',
    JSON_ARRAY('Livelihood assistance grant / starter business kit worth up to Php 20,000', 'Hands-on entrepreneurship and financial literacy training via TESDA/DTI', 'Mentorship and market linkage with local trade fairs'),
    'Visit your local OHDOS desk or DMW Regional Office XII Welfare and Reintegration Division to complete the Simple Business Plan form and verify your OFW record.',
    'Welfare and Reintegration Division (welfare.r12@dmw.gov.ph)',
    'Welfare and Reintegration',
    'div-003',
    JSON_ARRAY('livelihood', 'woman', 'women', 'pinay', 'balik pinay', 'bpbh', 'starter kit', 'business', 'domestic worker', 'household'),
    'Active',
    CURDATE(),
    NOW(),
    NOW()
  ),
  (
    'prog-003',
    'AKSYON',
    'AKSYON',
    NULL,
    'The frontline 24/7 comprehensive emergency crisis assistance fund providing repatriation, medical transport, relief, and legal rescue.',
    'The frontline 24/7 comprehensive emergency crisis assistance fund and quick-response program of the DMW, providing emergency repatriation, medical transport, humanitarian relief, and legal rescue to distressed overseas Filipinos.',
    'The frontline 24/7 comprehensive emergency crisis assistance fund and quick-response program of the DMW, providing emergency repatriation, medical transport, humanitarian relief, and legal rescue to distressed overseas Filipinos.',
    'Active or inactive OFWs facing acute distress, human rights abuse, war/conflict displacement, severe medical conditions, or illegal recruitment abroad.',
    'Active or inactive OFWs facing acute distress, human rights abuse, war/conflict displacement, severe medical conditions, or illegal recruitment abroad.',
    'OFW Passport or travel document details (or nearest relative report)\nIncident summary or distress notification from OFW/relative\nProof of relationship (if filed by immediate family member in Region XII)',
    JSON_ARRAY('OFW Passport or travel document details (or nearest relative report)', 'Incident summary or distress notification from OFW/relative', 'Proof of relationship (if filed by immediate family member in Region XII)'),
    'Emergency airfare repatriation and airport assistance in the Philippines\nImmediate humanitarian and medical financial relief\nLegal representation and interpreter services at destination country\nTemporary emergency shelter and subsistence allowance',
    JSON_ARRAY('Emergency airfare repatriation and airport assistance in the Philippines', 'Immediate humanitarian and medical financial relief', 'Legal representation and interpreter services at destination country', 'Temporary emergency shelter and subsistence allowance'),
    'Report immediately via the 24/7 DMW hotline 1348, your assigned local OHDOS desk, or contact the DMW Region XII Protection Division directly.',
    'Protection Division (protection.r12@dmw.gov.ph | Hotline: 1348)',
    'Protection',
    'div-001',
    JSON_ARRAY('emergency', 'repatriation', 'aksyon', 'distress', 'abuse', 'hospital', 'rescue', 'legal', 'crisis', 'urgent'),
    'Active',
    CURDATE(),
    NOW(),
    NOW()
  ),
  (
    'prog-004',
    'Livelihood Development Assistance Program',
    'LDAP',
    NULL,
    'A financial grant and capability-building initiative providing livelihood assistance to returning undocumented or distressed OFWs.',
    'A financial grant and capability-building initiative providing livelihood assistance to returning undocumented or distressed OFWs who are ineligible for regular OWWA loan windows.',
    'A financial grant and capability-building initiative providing livelihood assistance to returning undocumented or distressed OFWs who are ineligible for regular OWWA loan windows.',
    'Undocumented or irregular returning OFWs from Region XII who arrived back in the country and seek capital assistance to rebuild livelihoods.',
    'Undocumented or irregular returning OFWs from Region XII who arrived back in the country and seek capital assistance to rebuild livelihoods.',
    'Valid government ID with Region XII address\nCopy of passport showing arrival stamp or travel document\nCertificate of Attendance in Enterprise Development Training',
    JSON_ARRAY('Valid government ID with Region XII address', 'Copy of passport showing arrival stamp or travel document', 'Certificate of Attendance in Enterprise Development Training'),
    'Financial grant of up to Php 10,000 for enterprise capital\nBasic enterprise development training\nReferral to DOLE/DTI livelihood programs',
    JSON_ARRAY('Financial grant of up to Php 10,000 for enterprise capital', 'Basic enterprise development training', 'Referral to DOLE/DTI livelihood programs'),
    'Apply in person at your nearest OHDOS desk or the DMW Region XII Welfare and Reintegration Division with proof of return and valid identification.',
    'Welfare and Reintegration Division (welfare.r12@dmw.gov.ph)',
    'Welfare and Reintegration',
    'div-003',
    JSON_ARRAY('ldap', 'livelihood', 'undocumented', 'grant', 'financial assistance', 'capital', 'small business', 'enterprise'),
    'Active',
    CURDATE(),
    NOW(),
    NOW()
  ),
  (
    'prog-005',
    'Repatriation Assistance',
    'RA',
    NULL,
    'Assists OFWs who need to return to the Philippines due to emergencies, distressed employment situations, conflict, or disasters.',
    'Assists OFWs who need to return to the Philippines due to emergencies, distressed employment situations, conflict, disasters, or other urgent circumstances.',
    'Assists OFWs who need to return to the Philippines due to emergencies, distressed employment situations, conflict, disasters, or other urgent circumstances.',
    'Documented or undocumented OFWs experiencing distress, emergencies, conflict, abuse, or natural disasters abroad requiring repatriation.',
    'Documented or undocumented OFWs experiencing distress, emergencies, conflict, abuse, or natural disasters abroad requiring repatriation.',
    NULL,
    NULL,
    NULL,
    NULL,
    'Coordinate with DMW Regional Office XII Protection Division or nearest OHDOS desk.',
    'Protection Division (protection.r12@dmw.gov.ph)',
    'Protection',
    'div-001',
    JSON_ARRAY('repatriation', 'return to philippines', 'emergency', 'distressed ofw', 'disaster', 'conflict'),
    'Active',
    CURDATE(),
    NOW(),
    NOW()
  ),
  (
    'prog-006',
    'Provision of Assistance to Nationals',
    'ATN',
    NULL,
    'Provides welfare, legal, medical, and labor-related assistance to OFWs abroad and their families.',
    'Provides various forms of assistance to OFWs abroad, including welfare, legal, medical, and labor-related assistance in coordination with Migrant Workers Offices.',
    'Provides various forms of assistance to OFWs abroad, including welfare, legal, medical, and labor-related assistance in coordination with Migrant Workers Offices.',
    'All Overseas Filipino Workers and their immediate families in need of welfare, medical, emergency, or consular coordination abroad.',
    'All Overseas Filipino Workers and their immediate families in need of welfare, medical, emergency, or consular coordination abroad.',
    NULL,
    NULL,
    NULL,
    NULL,
    'Submit an inquiry through your nearest OHDOS desk or DMW Regional Office XII Protection Division.',
    'Protection Division (protection.r12@dmw.gov.ph)',
    'Protection',
    'div-001',
    JSON_ARRAY('atn', 'assistance to nationals', 'welfare assistance', 'medical assistance', 'ofw abroad'),
    'Active',
    CURDATE(),
    NOW(),
    NOW()
  ),
  (
    'prog-007',
    'Legal Assistance for OFWs',
    'Legal Assistance',
    NULL,
    'Provides legal support for labor, criminal, immigration, trafficking, and illegal recruitment cases involving OFWs.',
    'Provides legal support for labor, criminal, immigration, employment-related, trafficking, illegal recruitment, and other cases involving OFWs.',
    'Provides legal support for labor, criminal, immigration, employment-related, trafficking, illegal recruitment, and other cases involving OFWs.',
    'OFWs facing labor claims, immigration issues, criminal cases, human trafficking, illegal recruitment, or contract breaches.',
    'OFWs facing labor claims, immigration issues, criminal cases, human trafficking, illegal recruitment, or contract breaches.',
    NULL,
    NULL,
    NULL,
    NULL,
    'Coordinate with DMW Regional Office XII Protection Division or nearest OHDOS desk for case evaluation.',
    'Protection Division (protection.r12@dmw.gov.ph)',
    'Protection',
    'div-001',
    JSON_ARRAY('legal assistance', 'lawyer', 'legal support', 'illegal recruitment', 'trafficking'),
    'Active',
    CURDATE(),
    NOW(),
    NOW()
  ),
  (
    'prog-008',
    'Labor Assistance / Conciliation and Mediation',
    'CAM',
    NULL,
    'Helps OFWs address employer-employee disputes, unpaid wages, illegal dismissal, and contract violations.',
    'Helps OFWs address employer-employee disputes, unpaid wages, illegal dismissal, contract violations, and other employment concerns through conciliation and mediation.',
    'Helps OFWs address employer-employee disputes, unpaid wages, illegal dismissal, contract violations, and other employment concerns through conciliation and mediation.',
    'OFWs with employer-employee disputes, salary claims, contract violations, or illegal termination.',
    'OFWs with employer-employee disputes, salary claims, contract violations, or illegal termination.',
    NULL,
    NULL,
    NULL,
    NULL,
    'File a request for assistance with DMW Regional Office XII Protection Division or local OHDOS desk.',
    'Protection Division (protection.r12@dmw.gov.ph)',
    'Protection',
    'div-001',
    JSON_ARRAY('labor assistance', 'conciliation', 'mediation', 'unpaid wages', 'contract violation'),
    'Active',
    CURDATE(),
    NOW(),
    NOW()
  ),
  (
    'prog-009',
    'Government-to-Government Employment Program',
    'G2G',
    NULL,
    'Facilitates overseas employment opportunities through government-to-government arrangements with partner countries.',
    'Facilitates overseas employment opportunities through government-to-government arrangements with partner countries under DMW Pre-Employment and Government Placement Bureau services.',
    'Facilitates overseas employment opportunities through government-to-government arrangements with partner countries under DMW Pre-Employment and Government Placement Bureau services.',
    'Qualified Filipino jobseekers and OFWs meeting the job qualification standards set by bilateral government agreements.',
    'Qualified Filipino jobseekers and OFWs meeting the job qualification standards set by bilateral government agreements.',
    NULL,
    NULL,
    NULL,
    NULL,
    'Visit DMW Regional Office XII Processing Division or official DMW G2G portals.',
    'Processing Division (processing.r12@dmw.gov.ph)',
    'Processing',
    'div-002',
    JSON_ARRAY('g2g', 'government-to-government', 'overseas employment', 'government placement'),
    'Active',
    CURDATE(),
    NOW(),
    NOW()
  ),
  (
    'prog-010',
    'Balik-Manggagawa Services',
    'BM',
    NULL,
    'Services for returning OFWs, including employment documentation processing and Balik-Manggagawa OEC advisory.',
    'Services for returning OFWs, including employment/documentation processing and the online Balik-Manggagawa system.',
    'Services for returning OFWs, including employment/documentation processing and the online Balik-Manggagawa system.',
    'Returning OFWs with valid employment contracts returning to the same or new employer abroad.',
    'Returning OFWs with valid employment contracts returning to the same or new employer abroad.',
    NULL,
    NULL,
    NULL,
    NULL,
    'Process via DMW online services or visit DMW Regional Office XII Processing Division.',
    'Processing Division (processing.r12@dmw.gov.ph)',
    'Processing',
    'div-002',
    JSON_ARRAY('balik-manggagawa', 'returning ofw', 'oec', 'employment documentation'),
    'Active',
    CURDATE(),
    NOW(),
    NOW()
  ),
  (
    'prog-011',
    'OFW E-Registration / DMW Online Services',
    'E-Registration',
    NULL,
    'Digital services for OFW registration, records, employment documentation, and related transactions.',
    'Digital services for OFW registration, records, employment documentation, and related online transactions.',
    'Digital services for OFW registration, records, employment documentation, and related online transactions.',
    'All aspiring, active, or former Overseas Filipino Workers seeking official DMW registration and electronic document services.',
    'All aspiring, active, or former Overseas Filipino Workers seeking official DMW registration and electronic document services.',
    NULL,
    NULL,
    NULL,
    NULL,
    'Register via DMW online e-Registration portal or seek assistance at DMW Region XII Processing Division or OHDOS desk.',
    'Processing Division (processing.r12@dmw.gov.ph)',
    'Processing',
    'div-002',
    JSON_ARRAY('e-registration', 'ofw registration', 'dmw online services', 'ofw records'),
    'Active',
    CURDATE(),
    NOW(),
    NOW()
  );

-- 18.9 Core Program Requirements (Normalized)
INSERT IGNORE INTO `program_requirements`
  (`id`, `programId`, `requirementTitle`, `isMandatory`, `sortOrder`, `status`, `created_at`, `updated_at`)
VALUES
  ('pr-001', 'prog-001', 'Valid Professional Regulation Commission (PRC) Teacher License ID', 1, 1, 'Active', NOW(), NOW()),
  ('pr-002', 'prog-001', 'Proof of overseas employment (Passport with working visa / Contract)', 1, 2, 'Active', NOW(), NOW()),
  ('pr-003', 'prog-001', 'Certificate of Eligibility / Board Rating from PRC', 1, 3, 'Active', NOW(), NOW()),
  ('pr-004', 'prog-001', 'Updated Personal Data Sheet (PDS)', 1, 4, 'Active', NOW(), NOW()),
  ('pr-005', 'prog-002', 'DMW / OWWA OFW membership verification / record', 1, 1, 'Active', NOW(), NOW()),
  ('pr-006', 'prog-002', 'Barangay Certificate of Indigency or proof of return/displacement', 1, 2, 'Active', NOW(), NOW()),
  ('pr-007', 'prog-002', 'Valid government-issued identification card', 1, 3, 'Active', NOW(), NOW()),
  ('pr-008', 'prog-002', 'Approved Simple Business Plan (form provided by DMW)', 1, 4, 'Active', NOW(), NOW()),
  ('pr-009', 'prog-003', 'OFW Passport or travel document details (or nearest relative report)', 1, 1, 'Active', NOW(), NOW()),
  ('pr-010', 'prog-003', 'Incident summary or distress notification from OFW/relative', 1, 2, 'Active', NOW(), NOW()),
  ('pr-011', 'prog-003', 'Proof of relationship (if filed by immediate family member in Region XII)', 0, 3, 'Active', NOW(), NOW()),
  ('pr-012', 'prog-004', 'Valid government ID with Region XII address', 1, 1, 'Active', NOW(), NOW()),
  ('pr-013', 'prog-004', 'Copy of passport showing arrival stamp or travel document', 1, 2, 'Active', NOW(), NOW()),
  ('pr-014', 'prog-004', 'Certificate of Attendance in Enterprise Development Training', 1, 3, 'Active', NOW(), NOW());

-- 18.10 Concern Categories & Automatic Program/Division Routing Defaults
INSERT IGNORE INTO `concern_categories`
  (`id`, `categoryName`, `slug`, `description`, `defaultDivisionId`, `defaultDivisionName`, `defaultProgramId`, `status`, `sortOrder`, `created_at`, `updated_at`)
VALUES
  ('cc-001', 'Repatriation Assistance', 'repatriation-assistance', 'Emergency repatriation, crisis distress, and medical transport cases.', 'div-001', 'Protection', 'prog-005', 'Active', 1, NOW(), NOW()),
  ('cc-002', 'Livelihood & Reintegration Assistance', 'livelihood-reintegration-assistance', 'LDAP, BPBH, SPIMS, and reintegration livelihood programs.', 'div-003', 'Welfare and Reintegration', 'prog-004', 'Active', 2, NOW(), NOW()),
  ('cc-003', 'Contract Violation & Unpaid Wages', 'contract-violation-unpaid-wages', 'Conciliation, mediation, salary claims, and employer contract breaches.', 'div-001', 'Protection', 'prog-008', 'Active', 3, NOW(), NOW()),
  ('cc-004', 'Physical/Mental Distress & Welfare', 'physical-mental-distress-welfare', 'Assistance to nationals, welfare counseling, and family coordination.', 'div-001', 'Protection', 'prog-006', 'Active', 4, NOW(), NOW()),
  ('cc-005', 'Illegal Recruitment & Legal Assistance', 'illegal-recruitment-legal-assistance', 'Illegal recruitment reporting, human trafficking, and legal assistance.', 'div-001', 'Protection', 'prog-007', 'Active', 5, NOW(), NOW()),
  ('cc-006', 'Document Verification & OEC Advisory', 'document-verification-oec-advisory', 'Balik-Manggagawa, E-Registration, OEC, and employment contract verification.', 'div-002', 'Processing', 'prog-010', 'Active', 6, NOW(), NOW());

-- 18.11 Region XII Location Reference Hierarchy (Provinces, Municipalities/Cities & OHDOS Desks)
INSERT IGNORE INTO `provinces`
  (`id`, `provinceName`, `status`, `created_at`, `updated_at`)
VALUES
  ('prov-sc', 'South Cotabato', 'Active', NOW(), NOW()),
  ('prov-cot', 'Cotabato (North Cotabato)', 'Active', NOW(), NOW()),
  ('prov-sk', 'Sultan Kudarat', 'Active', NOW(), NOW()),
  ('prov-sar', 'Sarangani', 'Active', NOW(), NOW()),
  ('prov-cc', 'Cotabato City', 'Active', NOW(), NOW()),
  ('prov-mag', 'Maguindanao del Sur', 'Active', NOW(), NOW());

INSERT IGNORE INTO `municipalities`
  (`id`, `provinceId`, `municipalityName`, `status`, `created_at`, `updated_at`)
VALUES
  ('mun-sc-01', 'prov-sc', 'Koronadal City', 'Active', NOW(), NOW()),
  ('mun-sc-02', 'prov-sc', 'General Santos City', 'Active', NOW(), NOW()),
  ('mun-sc-03', 'prov-sc', 'Polomolok', 'Active', NOW(), NOW()),
  ('mun-sc-04', 'prov-sc', 'Surallah', 'Active', NOW(), NOW()),
  ('mun-sc-05', 'prov-sc', 'Tupi', 'Active', NOW(), NOW()),
  ('mun-sc-06', 'prov-sc', 'Banga', 'Active', NOW(), NOW()),
  ('mun-sc-07', 'prov-sc', 'Norala', 'Active', NOW(), NOW()),
  ('mun-sc-08', 'prov-sc', 'Santo Niño', 'Active', NOW(), NOW()),
  ('mun-sc-09', 'prov-sc', 'Tampakan', 'Active', NOW(), NOW()),
  ('mun-sc-10', 'prov-sc', 'Tantangan', 'Active', NOW(), NOW()),
  ('mun-sc-11', 'prov-sc', 'Lake Sebu', 'Active', NOW(), NOW()),
  ('mun-cot-01', 'prov-cot', 'Kidapawan City', 'Active', NOW(), NOW()),
  ('mun-cot-02', 'prov-cot', 'Makilala', 'Active', NOW(), NOW()),
  ('mun-cot-03', 'prov-cot', 'M''lang', 'Active', NOW(), NOW()),
  ('mun-cot-04', 'prov-cot', 'Tulunan', 'Active', NOW(), NOW()),
  ('mun-cot-05', 'prov-cot', 'Midsayap', 'Active', NOW(), NOW()),
  ('mun-cot-06', 'prov-cot', 'Pigcawayan', 'Active', NOW(), NOW()),
  ('mun-cot-07', 'prov-cot', 'Pikit', 'Active', NOW(), NOW()),
  ('mun-cot-08', 'prov-cot', 'Kabacan', 'Active', NOW(), NOW()),
  ('mun-cot-09', 'prov-cot', 'Carmen', 'Active', NOW(), NOW()),
  ('mun-cot-10', 'prov-cot', 'Antipas', 'Active', NOW(), NOW()),
  ('mun-cot-11', 'prov-cot', 'Arakan', 'Active', NOW(), NOW()),
  ('mun-cot-12', 'prov-cot', 'President Roxas', 'Active', NOW(), NOW()),
  ('mun-cot-13', 'prov-cot', 'Magpet', 'Active', NOW(), NOW()),
  ('mun-cot-14', 'prov-cot', 'Banisilan', 'Active', NOW(), NOW()),
  ('mun-cot-15', 'prov-cot', 'Alamada', 'Active', NOW(), NOW()),
  ('mun-cot-16', 'prov-cot', 'Aleosan', 'Active', NOW(), NOW()),
  ('mun-cot-17', 'prov-cot', 'Libungan', 'Active', NOW(), NOW()),
  ('mun-cot-18', 'prov-cot', 'Matalam', 'Active', NOW(), NOW()),
  ('mun-sk-01', 'prov-sk', 'Tacurong City', 'Active', NOW(), NOW()),
  ('mun-sk-02', 'prov-sk', 'Isulan', 'Active', NOW(), NOW()),
  ('mun-sk-03', 'prov-sk', 'Esperanza', 'Active', NOW(), NOW()),
  ('mun-sk-04', 'prov-sk', 'Bagumbayan', 'Active', NOW(), NOW()),
  ('mun-sk-05', 'prov-sk', 'Lebak', 'Active', NOW(), NOW()),
  ('mun-sk-06', 'prov-sk', 'Kalamansig', 'Active', NOW(), NOW()),
  ('mun-sk-07', 'prov-sk', 'Columbio', 'Active', NOW(), NOW()),
  ('mun-sk-08', 'prov-sk', 'President Quirino', 'Active', NOW(), NOW()),
  ('mun-sk-09', 'prov-sk', 'Lambayong', 'Active', NOW(), NOW()),
  ('mun-sk-10', 'prov-sk', 'Senator Ninoy Aquino', 'Active', NOW(), NOW()),
  ('mun-sk-11', 'prov-sk', 'Palimbang', 'Active', NOW(), NOW()),
  ('mun-sk-12', 'prov-sk', 'Lutayan', 'Active', NOW(), NOW()),
  ('mun-sar-01', 'prov-sar', 'Alabel', 'Active', NOW(), NOW()),
  ('mun-sar-02', 'prov-sar', 'Glan', 'Active', NOW(), NOW()),
  ('mun-sar-03', 'prov-sar', 'Kiamba', 'Active', NOW(), NOW()),
  ('mun-sar-04', 'prov-sar', 'Maasim', 'Active', NOW(), NOW()),
  ('mun-sar-05', 'prov-sar', 'Maitum', 'Active', NOW(), NOW()),
  ('mun-sar-06', 'prov-sar', 'Malapatan', 'Active', NOW(), NOW()),
  ('mun-sar-07', 'prov-sar', 'Malungon', 'Active', NOW(), NOW()),
  ('mun-cc-01', 'prov-cc', 'Cotabato City', 'Active', NOW(), NOW()),
  ('mun-mag-01', 'prov-mag', 'Buluan', 'Active', NOW(), NOW()),
  ('mun-mag-02', 'prov-mag', 'Datu Paglas', 'Active', NOW(), NOW()),
  ('mun-mag-03', 'prov-mag', 'Shariff Aguak', 'Active', NOW(), NOW()),
  ('mun-mag-04', 'prov-mag', 'Pagalungan', 'Active', NOW(), NOW());

INSERT IGNORE INTO `ohdos_locations`
  (`id`, `provinceId`, `municipalityId`, `province`, `municipalityCity`, `locationName`, `officeHall`, `address`, `contactNumber`, `notes`, `status`, `created_at`, `updated_at`)
VALUES
  ('loc-sc-01', 'prov-sc', 'mun-sc-01', 'South Cotabato', 'Koronadal City', 'OHDOS Koronadal City Desk / Regional Office', 'City Hall', '3rd Floor, Prime Regional Center, Carpenter Hill, Koronadal City, South Cotabato', '(083) 228-1234', 'Co-located with DMW Regional Office XII and City Government Public Employment Service Office.', 'Active', NOW(), NOW()),
  ('loc-sc-02', 'prov-sc', 'mun-sc-02', 'South Cotabato', 'General Santos City', 'OHDOS General Santos City Help Desk', 'City Hall', NULL, NULL, NULL, 'Active', NOW(), NOW()),
  ('loc-sc-03', 'prov-sc', 'mun-sc-03', 'South Cotabato', 'Polomolok', 'OHDOS Polomolok Help Desk', 'Municipal Hall', NULL, NULL, NULL, 'Active', NOW(), NOW()),
  ('loc-sc-04', 'prov-sc', 'mun-sc-04', 'South Cotabato', 'Surallah', 'OHDOS Surallah Help Desk', 'Municipal Hall', NULL, NULL, NULL, 'Active', NOW(), NOW()),
  ('loc-cot-01', 'prov-cot', 'mun-cot-01', 'Cotabato (North Cotabato)', 'Kidapawan City', 'OHDOS Kidapawan City Satellite Desk', 'City Hall', NULL, NULL, NULL, 'Active', NOW(), NOW()),
  ('loc-sk-01', 'prov-sk', 'mun-sk-02', 'Sultan Kudarat', 'Isulan', 'OHDOS Isulan Desk / Provincial Capitol', 'Provincial Hall', NULL, NULL, NULL, 'Active', NOW(), NOW()),
  ('loc-sk-02', 'prov-sk', 'mun-sk-01', 'Sultan Kudarat', 'Tacurong City', 'OHDOS Tacurong City Desk', 'City Hall', NULL, NULL, NULL, 'Active', NOW(), NOW()),
  ('loc-sar-01', 'prov-sar', 'mun-sar-01', 'Sarangani', 'Alabel', 'OHDOS Alabel Desk / Provincial Capitol', 'Provincial Hall', NULL, NULL, NULL, 'Active', NOW(), NOW()),
  ('loc-cc-01', 'prov-cc', 'mun-cc-01', 'Cotabato City', 'Cotabato City', 'OHDOS Cotabato City Help Desk', 'City Hall', NULL, NULL, NULL, 'Active', NOW(), NOW());

-- 18.12 Document Categories & FAQ Categories
INSERT IGNORE INTO `document_categories`
  (`id`, `categoryCode`, `categoryName`, `description`, `isActive`, `created_at`)
VALUES
  ('doccat-01', 'ID_PASSPORT', 'Identification & Travel Documents', 'Valid government IDs, passports, visas, and travel records.', 1, NOW()),
  ('doccat-02', 'CONTRACT_LABOR', 'Employment Contracts & Wage Claims', 'Verified contracts, payslips, and employment records.', 1, NOW()),
  ('doccat-03', 'LIVELIHOOD_PLAN', 'Business Plan & Program Requirements', 'Simple business plans, PRC licenses, and training certificates.', 1, NOW()),
  ('doccat-04', 'ENDORSEMENT_SUPPORT', 'Endorsement Supporting Documents', 'Medical certificates, barangay indigency, and referral attachments.', 1, NOW());

INSERT IGNORE INTO `faq_categories`
  (`id`, `name`, `description`, `displayOrder`, `status`, `created_at`, `updated_at`)
VALUES
  ('faq-cat-01', 'General Information', 'Mandate, regional jurisdiction, office locations, and general inquiry channels of DMW Region XII.', 1, 'Active', NOW(), NOW()),
  ('faq-cat-02', 'OFW Assistance', 'Emergency repatriation, distress reporting, legal help, psycho-social counseling, and welfare support.', 2, 'Active', NOW(), NOW()),
  ('faq-cat-03', 'DMW Programs', 'Approved reintegration and livelihood assistance programs including SPIMS, BPBH, AKSYON, and LDAP.', 3, 'Active', NOW(), NOW()),
  ('faq-cat-04', 'Referrals and Endorsements', 'Official intake referrals, inter-agency endorsements, letter issuances, tracking codes, and status inquiries.', 4, 'Active', NOW(), NOW()),
  ('faq-cat-05', 'OHDO Offices', 'Designated municipal, city, and provincial Overseas Filipino Worker Help Desk Officers across SOCCSKSARGEN.', 5, 'Active', NOW(), NOW());

-- ============================================================================
-- 19. ONE INITIAL ADMINISTRATOR ACCOUNT
--     IMPORTANT: Password is intentionally left NULL so NO plaintext or
--     invented hash is stored in SQL. Run scripts/setup_admin.php using PHP
--     on the server to securely set the authorized email and password_hash().
-- ============================================================================

INSERT IGNORE INTO `users`
  (`id`, `fullName`, `username`, `email`, `password`, `role`, `roleId`, `division`, `divisionId`, `position`, `positionId`, `status`, `dateCreated`, `created_at`, `updated_at`)
VALUES
  (
    'usr-admin-001',
    'IMS System Administrator',
    'admin',
    'admin@ims.dole12.com',
    NULL,
    'Administrator',
    'role-admin',
    NULL,
    NULL,
    'System Administrator',
    'pos-001',
    'Active',
    CURDATE(),
    NOW(),
    NOW()
  );

INSERT IGNORE INTO `user_roles`
  (`id`, `userId`, `roleId`, `assignedByUserId`, `assignedAt`)
VALUES
  ('ur-admin-001', 'usr-admin-001', 'role-admin', NULL, NOW());

-- ============================================================================
-- 20. VERIFICATION QUERIES
-- ============================================================================

-- 20.1 List all created tables in ims_db
SELECT TABLE_NAME, ENGINE, TABLE_COLLATION
FROM information_schema.TABLES
WHERE TABLE_SCHEMA = 'ims_db'
ORDER BY TABLE_NAME;

-- 20.2 Check the initial Administrator account (ensure only 1 user & password setup status)
SELECT id, fullName, username, email, role, roleId, status,
       CASE WHEN password IS NULL THEN 'SETUP_REQUIRED_RUN_SETUP_ADMIN_PHP' ELSE 'HASH_CONFIGURED' END AS passwordStatus
FROM `ims_db`.`users`;

-- 20.3 Check configured system roles
SELECT id, roleName, isSystem, status
FROM `ims_db`.`roles`
ORDER BY id;

-- 20.4 Check approved DMW programs
SELECT id, name, acronym, contactDivision, status
FROM `ims_db`.`approved_programs`
ORDER BY id;

-- 20.5 Check foreign key relationships across ims_db
SELECT TABLE_NAME, CONSTRAINT_NAME, COLUMN_NAME, REFERENCED_TABLE_NAME, REFERENCED_COLUMN_NAME
FROM information_schema.KEY_COLUMN_USAGE
WHERE TABLE_SCHEMA = 'ims_db'
  AND REFERENCED_TABLE_NAME IS NOT NULL
ORDER BY TABLE_NAME, CONSTRAINT_NAME;
