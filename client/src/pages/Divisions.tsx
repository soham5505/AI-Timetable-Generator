import { CrudPage } from '../components/CrudPage';

export default function Divisions() {
  return (
    <CrudPage
      title="Divisions"
      description="Manage class divisions/sections for each academic level and year."
      resource="divisions"
      fields={[
        {
          key: 'academicYearId',
          label: 'Academic Year',
          type: 'select',
          required: true,
          source: 'academic-years',
          optionLabel: (y) => y.name,
        },
        {
          key: 'academicLevelId',
          label: 'Academic Level',
          type: 'select',
          required: true,
          source: 'academic-levels',
          optionLabel: (l) => `${l.program?.code ?? ''} - ${l.name}`,
        },
        { key: 'name', label: 'Division Name (e.g. Division A)', required: true },
        {
          key: 'enrollment',
          label: 'Student Count / Enrollment',
          type: 'number',
          min: 0,
        },
        { key: 'isActive', label: 'Active', type: 'checkbox' },
      ]}
      columns={[
        { label: 'Year', value: (row) => row.academicYear?.name ?? '—' },
        {
          label: 'Program & Level',
          value: (row) =>
            row.academicLevel
              ? `${row.academicLevel.program?.name ?? ''} (${row.academicLevel.name})`
              : '—',
        },
        { label: 'Division', value: (row) => row.name },
        { label: 'Enrollment', value: (row) => row.enrollment ?? 0 },
        { label: 'Active', value: (row) => (row.isActive ? 'Yes' : 'No') },
      ]}
    />
  );
}
