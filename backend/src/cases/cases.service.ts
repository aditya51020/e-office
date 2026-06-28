import { Injectable, NotFoundException } from '@nestjs/common';

@Injectable()
export class CasesService {
  private readonly mockCases = [
    {
      caseNo: 'WP/123/2026',
      year: 2026,
      caseType: 'WRIT_PETITION',
      parties: 'Aditya vs State of Maharashtra',
      status: 'PENDING',
      court: 'High Court of Bombay',
      establishment: 'Appellate Side',
    },
    {
      caseNo: 'CA/456/2025',
      year: 2025,
      caseType: 'CIVIL_APPEAL',
      parties: 'Jane Doe vs John Smith',
      status: 'DISPOSED',
      court: 'District Court, Pune',
      establishment: 'Civil Division',
    },
    {
      caseNo: 'CRM/789/2024',
      year: 2024,
      caseType: 'CRIMINAL_REVISION',
      parties: 'Public Prosecutor vs Rahul Sharma',
      status: 'HEARING',
      court: 'Sessions Court, Mumbai',
      establishment: 'Criminal Department',
    },
    {
      caseNo: 'test123',
      year: 2026,
      caseType: 'WRIT_PETITION',
      parties: 'Test User vs System',
      status: 'HEARING',
      court: 'High Court of Bombay',
      establishment: 'Test Branch',
    },
    {
      caseNo: 'WP/101/2026',
      year: 2026,
      caseType: 'WRIT_PETITION',
      parties: 'Mali vs Union of India',
      status: 'PENDING',
      court: 'High Court of Bombay',
      establishment: 'Registry Branch',
    },
  ];

  private readonly caseTypes = [
    { value: 'WRIT_PETITION', label: 'Writ Petition (WP)' },
    { value: 'CIVIL_APPEAL', label: 'Civil Appeal (CA)' },
    { value: 'CRIMINAL_REVISION', label: 'Criminal Revision (CRM)' },
    { value: 'CONTEMPT_PETITION', label: 'Contempt Petition (CP)' },
    { value: 'SPECIAL_LEAVE_PETITION', label: 'Special Leave Petition (SLP)' },
    { value: 'ORIGINAL_APPLICATION', label: 'Original Application (OA)' },
  ];

  async search(query: string, year?: number) {
    // Simulate real-time fetch delay
    await new Promise((resolve) => setTimeout(resolve, 800));

    // Try finding by exact caseNo or by reconstructing from query + year
    const found = this.mockCases.find((c) => {
      const matchFull = c.caseNo.toLowerCase() === query.toLowerCase();
      const matchSplit = year && c.caseNo.toLowerCase().includes(query.toLowerCase()) && c.year === year;
      return matchFull || matchSplit;
    });

    if (!found) {
      throw new NotFoundException(`Case matching "${query}"${year ? ` in ${year}` : ''} not found.`);
    }

    return found;
  }

  async getCaseTypes(query: string) {
    if (!query) return this.caseTypes;
    
    const lowerQuery = query.toLowerCase();
    return this.caseTypes.filter(
      (t) => 
        t.label.toLowerCase().includes(lowerQuery) || 
        t.value.toLowerCase().includes(lowerQuery)
    );
  }
}
