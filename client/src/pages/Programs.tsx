import { CrudPage } from '../components/CrudPage';

export default function Programs() {
  return (
    <CrudPage
      title="Programs"
      description="Manage degree programs and branches (e.g., Information Technology, MCA)."
      resource="programs"
      fields={[
        { key: 'name', label: 'Program Name', required: true },
        { key: 'code', label: 'Code', required: true },
        {
          key: 'departmentId',
          label: 'Department',
          type: 'select',
          source: 'departments',
          optionLabel: (d) => `${d.name} (${d.code})`,
        },
      ]}
      columns={[
        { label: 'Code', value: (row) => row.code },
        { label: 'Program Name', value: (row) => row.name },
        {
          label: 'Department',
          value: (row) => row.department?.name ?? '—',
        },
      ]}
    />
  );
}
