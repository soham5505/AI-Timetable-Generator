import { CrudPage } from '../components/CrudPage';

export default function AcademicLevels() {
  return (
    <CrudPage
      title="Academic Levels"
      description="Define year levels within programs (e.g. First Year, Second Year)."
      resource="academic-levels"
      fields={[
        {
          key: 'programId',
          label: 'Program',
          type: 'select',
          required: true,
          source: 'programs',
          optionLabel: (p) => `${p.name} (${p.code})`,
        },
        { key: 'name', label: 'Level Name (e.g. Second Year)', required: true },
        {
          key: 'orderIndex',
          label: 'Order Sequence (1, 2, 3, 4)',
          type: 'number',
          min: 1,
          required: true,
        },
      ]}
      columns={[
        { label: 'Program', value: (row) => row.program?.name ?? '—' },
        { label: 'Level Name', value: (row) => row.name },
        { label: 'Order', value: (row) => row.orderIndex },
      ]}
    />
  );
}
