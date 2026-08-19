import { CrudPage } from '../components/CrudPage';

export default function Zones() {
  return (
    <CrudPage
      title="Zones & Resource Areas"
      description="Manage department zones and logical resource areas within campus buildings."
      resource="zones"
      fields={[
        {
          key: 'buildingId',
          label: 'Building',
          type: 'select',
          required: true,
          source: 'buildings',
          optionLabel: (b) => `${b.name} (${b.code})`,
        },
        { key: 'name', label: 'Zone Name (e.g. IT Zone, MCA Area)', required: true },
        { key: 'code', label: 'Zone Code (Optional)', type: 'text' },
        {
          key: 'departmentId',
          label: 'Controlling Department (Optional)',
          type: 'select',
          source: 'departments',
          optionLabel: (d) => `${d.name} (${d.code})`,
        },
        { key: 'description', label: 'Description', type: 'text' },
        { key: 'isActive', label: 'Active', type: 'checkbox' },
      ]}
      columns={[
        { label: 'Building', value: (row) => row.building?.name ?? '—' },
        { label: 'Zone Name', value: (row) => row.name },
        { label: 'Department', value: (row) => row.department?.name ?? 'Common / Shared' },
        {
          label: 'Rooms Count',
          value: (row) => (Array.isArray(row.rooms) ? row.rooms.length : 0),
        },
        { label: 'Active', value: (row) => (row.isActive ? 'Yes' : 'No') },
      ]}
    />
  );
}
