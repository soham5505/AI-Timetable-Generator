import { CrudPage } from '../components/CrudPage';

export default function AcademicYears() {
  return (
    <CrudPage
      title="Academic Years"
      description="Manage calendar years for academic scheduling."
      resource="academic-years"
      fields={[
        { key: 'name', label: 'Name (e.g. 2026-27)', required: true },
        { key: 'startDate', label: 'Start Date', type: 'text', required: true },
        { key: 'endDate', label: 'End Date', type: 'text', required: true },
        { key: 'isActive', label: 'Active Year', type: 'checkbox' },
      ]}
      columns={[
        { label: 'Name', value: (row) => row.name },
        {
          label: 'Start Date',
          value: (row) =>
            row.startDate ? new Date(row.startDate).toLocaleDateString() : '—',
        },
        {
          label: 'End Date',
          value: (row) =>
            row.endDate ? new Date(row.endDate).toLocaleDateString() : '—',
        },
        {
          label: 'Active',
          value: (row) => (row.isActive ? 'Yes' : 'No'),
        },
      ]}
    />
  );
}
