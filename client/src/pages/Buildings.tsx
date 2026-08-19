import { CrudPage } from '../components/CrudPage';

export default function Buildings() {
  return (
    <CrudPage
      title="Buildings"
      description="Manage college campus buildings (e.g., Admin, Electrical, Mechanical Buildings)."
      resource="buildings"
      fields={[
        { key: 'name', label: 'Building Name', required: true },
        { key: 'code', label: 'Building Code (e.g. ADMIN, MECH)', required: true },
        { key: 'description', label: 'Description / Location Notes', type: 'text' },
        { key: 'isActive', label: 'Active Building', type: 'checkbox' },
      ]}
      columns={[
        { label: 'Code', value: (row) => row.code },
        { label: 'Building Name', value: (row) => row.name },
        { label: 'Description', value: (row) => row.description ?? '—' },
        {
          label: 'Zones Count',
          value: (row) => (Array.isArray(row.zones) ? row.zones.length : 0),
        },
        { label: 'Active', value: (row) => (row.isActive ? 'Yes' : 'No') },
      ]}
    />
  );
}
