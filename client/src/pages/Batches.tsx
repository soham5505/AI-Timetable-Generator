import { CrudPage } from '../components/CrudPage';

export default function Batches() {
  return (
    <CrudPage
      title="Batches"
      description="Manage practical/lab batches within divisions."
      resource="batches"
      fields={[
        {
          key: 'divisionId',
          label: 'Division',
          type: 'select',
          required: true,
          source: 'divisions',
          optionLabel: (d) =>
            `${d.academicLevel?.program?.code ?? ''} ${d.academicLevel?.name ?? ''} - ${d.name} (${d.academicYear?.name ?? ''})`,
        },
        { key: 'name', label: 'Batch Name (e.g. Batch A1)', required: true },
        {
          key: 'enrollment',
          label: 'Batch Student Count (Optional)',
          type: 'number',
          min: 0,
        },
        { key: 'isActive', label: 'Active', type: 'checkbox' },
      ]}
      columns={[
        {
          label: 'Division Details',
          value: (row) =>
            row.division
              ? `${row.division.academicLevel?.program?.code ?? ''} ${row.division.academicLevel?.name ?? ''} - ${row.division.name}`
              : '—',
        },
        { label: 'Batch Name', value: (row) => row.name },
        { label: 'Enrollment', value: (row) => row.enrollment ?? '—' },
        { label: 'Active', value: (row) => (row.isActive ? 'Yes' : 'No') },
      ]}
    />
  );
}
