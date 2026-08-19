-- CreateEnum
CREATE TYPE "ResourceType" AS ENUM ('CLASSROOM', 'LAB', 'WORKSHOP', 'SEMINAR_ROOM', 'OTHER');

-- AlterTable Classroom
ALTER TABLE "Classroom"
    ADD COLUMN "buildingId" INTEGER,
    ADD COLUMN "zoneId" INTEGER,
    ADD COLUMN "type" "ResourceType" NOT NULL DEFAULT 'CLASSROOM',
    ADD COLUMN "isActive" BOOLEAN NOT NULL DEFAULT true,
    ADD COLUMN "capabilities" TEXT[] DEFAULT ARRAY[]::TEXT[],
    ADD COLUMN "posX" INTEGER,
    ADD COLUMN "posY" INTEGER,
    ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE "Classroom" ALTER COLUMN "building" SET DEFAULT '';

-- CreateTable Building
CREATE TABLE "Building" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Building_pkey" PRIMARY KEY ("id")
);

-- CreateTable Zone
CREATE TABLE "Zone" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "description" TEXT,
    "buildingId" INTEGER NOT NULL,
    "departmentId" INTEGER,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Zone_pkey" PRIMARY KEY ("id")
);

-- CreateTable _PreferredProgramRooms
CREATE TABLE "_PreferredProgramRooms" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL
);

-- CreateTable _AllowedProgramRooms
CREATE TABLE "_AllowedProgramRooms" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL
);

-- CreateTable _RestrictedProgramRooms
CREATE TABLE "_RestrictedProgramRooms" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL
);

-- CreateTable _PreferredDepartmentRooms
CREATE TABLE "_PreferredDepartmentRooms" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL
);

-- CreateTable _AllowedDepartmentRooms
CREATE TABLE "_AllowedDepartmentRooms" (
    "A" INTEGER NOT NULL,
    "B" INTEGER NOT NULL
);

-- Unique Indexes
CREATE UNIQUE INDEX "Building_name_key" ON "Building"("name");
CREATE UNIQUE INDEX "Building_code_key" ON "Building"("code");
CREATE UNIQUE INDEX "Zone_buildingId_name_key" ON "Zone"("buildingId", "name");
CREATE INDEX "Zone_buildingId_idx" ON "Zone"("buildingId");
CREATE INDEX "Zone_departmentId_idx" ON "Zone"("departmentId");

CREATE INDEX "Classroom_buildingId_idx" ON "Classroom"("buildingId");
CREATE INDEX "Classroom_zoneId_idx" ON "Classroom"("zoneId");

-- Join Table Indexes
CREATE UNIQUE INDEX "_PreferredProgramRooms_AB_unique" ON "_PreferredProgramRooms"("A", "B");
CREATE INDEX "_PreferredProgramRooms_B_index" ON "_PreferredProgramRooms"("B");

CREATE UNIQUE INDEX "_AllowedProgramRooms_AB_unique" ON "_AllowedProgramRooms"("A", "B");
CREATE INDEX "_AllowedProgramRooms_B_index" ON "_AllowedProgramRooms"("B");

CREATE UNIQUE INDEX "_RestrictedProgramRooms_AB_unique" ON "_RestrictedProgramRooms"("A", "B");
CREATE INDEX "_RestrictedProgramRooms_B_index" ON "_RestrictedProgramRooms"("B");

CREATE UNIQUE INDEX "_PreferredDepartmentRooms_AB_unique" ON "_PreferredDepartmentRooms"("A", "B");
CREATE INDEX "_PreferredDepartmentRooms_B_index" ON "_PreferredDepartmentRooms"("B");

CREATE UNIQUE INDEX "_AllowedDepartmentRooms_AB_unique" ON "_AllowedDepartmentRooms"("A", "B");
CREATE INDEX "_AllowedDepartmentRooms_B_index" ON "_AllowedDepartmentRooms"("B");

-- Foreign Keys
ALTER TABLE "Zone" ADD CONSTRAINT "Zone_buildingId_fkey" FOREIGN KEY ("buildingId") REFERENCES "Building"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Zone" ADD CONSTRAINT "Zone_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Classroom" ADD CONSTRAINT "Classroom_buildingId_fkey" FOREIGN KEY ("buildingId") REFERENCES "Building"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Classroom" ADD CONSTRAINT "Classroom_zoneId_fkey" FOREIGN KEY ("zoneId") REFERENCES "Zone"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "_PreferredProgramRooms" ADD CONSTRAINT "_PreferredProgramRooms_A_fkey" FOREIGN KEY ("A") REFERENCES "Classroom"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_PreferredProgramRooms" ADD CONSTRAINT "_PreferredProgramRooms_B_fkey" FOREIGN KEY ("B") REFERENCES "Program"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "_AllowedProgramRooms" ADD CONSTRAINT "_AllowedProgramRooms_A_fkey" FOREIGN KEY ("A") REFERENCES "Classroom"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_AllowedProgramRooms" ADD CONSTRAINT "_AllowedProgramRooms_B_fkey" FOREIGN KEY ("B") REFERENCES "Program"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "_RestrictedProgramRooms" ADD CONSTRAINT "_RestrictedProgramRooms_A_fkey" FOREIGN KEY ("A") REFERENCES "Classroom"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_RestrictedProgramRooms" ADD CONSTRAINT "_RestrictedProgramRooms_B_fkey" FOREIGN KEY ("B") REFERENCES "Program"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "_PreferredDepartmentRooms" ADD CONSTRAINT "_PreferredDepartmentRooms_A_fkey" FOREIGN KEY ("A") REFERENCES "Classroom"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_PreferredDepartmentRooms" ADD CONSTRAINT "_PreferredDepartmentRooms_B_fkey" FOREIGN KEY ("B") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "_AllowedDepartmentRooms" ADD CONSTRAINT "_AllowedDepartmentRooms_A_fkey" FOREIGN KEY ("A") REFERENCES "Classroom"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "_AllowedDepartmentRooms" ADD CONSTRAINT "_AllowedDepartmentRooms_B_fkey" FOREIGN KEY ("B") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;
