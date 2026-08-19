-- Phase 1: Add configurable academic structure
-- AddTable: AcademicYear
CREATE TABLE "AcademicYear" (
    "id"        SERIAL NOT NULL,
    "name"      TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate"   TIMESTAMP(3) NOT NULL,
    "isActive"  BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicYear_pkey" PRIMARY KEY ("id")
);

-- AddTable: Program
CREATE TABLE "Program" (
    "id"           SERIAL NOT NULL,
    "name"         TEXT NOT NULL,
    "code"         TEXT NOT NULL,
    "departmentId" INTEGER,
    "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"    TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Program_pkey" PRIMARY KEY ("id")
);

-- AddTable: AcademicLevel
CREATE TABLE "AcademicLevel" (
    "id"         SERIAL NOT NULL,
    "name"       TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "programId"  INTEGER NOT NULL,
    "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"  TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicLevel_pkey" PRIMARY KEY ("id")
);

-- AddTable: Division
CREATE TABLE "Division" (
    "id"              SERIAL NOT NULL,
    "name"            TEXT NOT NULL,
    "enrollment"      INTEGER NOT NULL DEFAULT 0,
    "isActive"        BOOLEAN NOT NULL DEFAULT true,
    "academicYearId"  INTEGER NOT NULL,
    "academicLevelId" INTEGER NOT NULL,
    "createdAt"       TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"       TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Division_pkey" PRIMARY KEY ("id")
);

-- AddTable: Batch
CREATE TABLE "Batch" (
    "id"         SERIAL NOT NULL,
    "name"       TEXT NOT NULL,
    "enrollment" INTEGER,
    "isActive"   BOOLEAN NOT NULL DEFAULT true,
    "divisionId" INTEGER NOT NULL,
    "createdAt"  TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt"  TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Batch_pkey" PRIMARY KEY ("id")
);

-- CreateUniqueIndex: AcademicYear.name
CREATE UNIQUE INDEX "AcademicYear_name_key" ON "AcademicYear"("name");

-- CreateUniqueIndex: Program.code
CREATE UNIQUE INDEX "Program_code_key" ON "Program"("code");

-- CreateIndex: Program.departmentId
CREATE INDEX "Program_departmentId_idx" ON "Program"("departmentId");

-- CreateUniqueIndex: AcademicLevel(programId, orderIndex)
CREATE UNIQUE INDEX "AcademicLevel_programId_orderIndex_key" ON "AcademicLevel"("programId", "orderIndex");

-- CreateIndex: AcademicLevel.programId
CREATE INDEX "AcademicLevel_programId_idx" ON "AcademicLevel"("programId");

-- CreateUniqueIndex: Division(academicYearId, academicLevelId, name)
CREATE UNIQUE INDEX "Division_academicYearId_academicLevelId_name_key" ON "Division"("academicYearId", "academicLevelId", "name");

-- CreateIndex: Division.academicYearId
CREATE INDEX "Division_academicYearId_idx" ON "Division"("academicYearId");

-- CreateIndex: Division.academicLevelId
CREATE INDEX "Division_academicLevelId_idx" ON "Division"("academicLevelId");

-- CreateUniqueIndex: Batch(divisionId, name)
CREATE UNIQUE INDEX "Batch_divisionId_name_key" ON "Batch"("divisionId", "name");

-- CreateIndex: Batch.divisionId
CREATE INDEX "Batch_divisionId_idx" ON "Batch"("divisionId");

-- AddForeignKey: Program → Department
ALTER TABLE "Program" ADD CONSTRAINT "Program_departmentId_fkey"
    FOREIGN KEY ("departmentId") REFERENCES "Department"("id")
    ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey: AcademicLevel → Program
ALTER TABLE "AcademicLevel" ADD CONSTRAINT "AcademicLevel_programId_fkey"
    FOREIGN KEY ("programId") REFERENCES "Program"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: Division → AcademicYear
ALTER TABLE "Division" ADD CONSTRAINT "Division_academicYearId_fkey"
    FOREIGN KEY ("academicYearId") REFERENCES "AcademicYear"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: Division → AcademicLevel
ALTER TABLE "Division" ADD CONSTRAINT "Division_academicLevelId_fkey"
    FOREIGN KEY ("academicLevelId") REFERENCES "AcademicLevel"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey: Batch → Division
ALTER TABLE "Batch" ADD CONSTRAINT "Batch_divisionId_fkey"
    FOREIGN KEY ("divisionId") REFERENCES "Division"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE;
