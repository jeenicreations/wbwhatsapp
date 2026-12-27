import Papa from 'papaparse';
import { formatDateTime } from './phone';

export function exportLeadsToCSV(leads, filename = 'nexuslead_export.csv') {
  const rows = leads.map((l) => ({
    Name: l.name,
    Phone: l.phone,
    Email: l.email || '',
    'Primary Brand': l.primaryBrand || '',
    'Interested Brands': (l.interestedBrands || []).join(' | '),
    Campaign: l.campaignName || '',
    'Ad Source': l.adSource || '',
    'Assigned Employee': l.assignedEmployeeName || 'Unassigned',
    Status: l.status || 'New',
    'Notes Count': (l.notes || []).length,
    'Latest Note': l.notes?.length ? l.notes[l.notes.length - 1].text : '',
    'Created At': formatDateTime(l.createdAt),
  }));

  const csv = Papa.unparse(rows);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function parseCSVFile(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim().toLowerCase(),
      complete: (results) => resolve(results.data || []),
      error: (err) => reject(err),
    });
  });
}

export function downloadCSVTemplate(type = 'leads') {
  const content =
    type === 'leads'
      ? 'name,phone,email,brand,campaign,adSource\nRahul Sharma,9876543210,rahul@example.com,World Building,AI SaaS Launch,Meta Lead Ad\nPriya Nair,+919811223344,priya@example.com,GoVyapar,GST Billing Ads,WhatsApp\n'
      : 'name,email,phone,role,assignedBrands\nArjun Mehta,arjun@nexuslead.in,+919820011223,employee,World Building|GoVyapar\nSneha Kapoor,sneha@nexuslead.in,+919820044556,employee,*\n';

  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = type === 'leads' ? 'leads_import_template.csv' : 'employees_import_template.csv';
  a.click();
  URL.revokeObjectURL(url);
}
