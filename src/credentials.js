// Every certificate, in one place. `top: true` puts it in the short list; everything else is
// grouped by area behind one control, so the page stays the same length however many are added.
export const areas = ['Product and agile', 'Mortgage and finance', 'Cloud and AI', 'Data and analytics'];

export const credentials = [
  { name: 'SnowPro Core Certification', by: 'Snowflake', when: '2026', area: 3, top: true, why: 'Proctored proof I know the data platform my products run on' },
  { name: 'Professional Scrum Product Owner I', by: 'Scrum.org', when: '2019', area: 0, top: true, why: 'Owning a backlog and the value it delivers' },
  { name: 'Accredited Mortgage Professional (AMP)', by: 'Mortgage Bankers Association', when: '2026', area: 1, top: true, why: 'The accreditation earned by completing the School of Mortgage Banking',
    via: 'Earned by completing School of Mortgage Banking I, II and III and passing two exams.' },
  { name: 'School of Mortgage Banking I, II and III', by: 'Mortgage Bankers Association', when: '2024 to 2026', area: 1, count: 3, partOf: 'Completed toward the AMP accreditation.', why: 'How the mortgage business works, end to end' },
  { name: 'Azure AI Fundamentals', by: 'Microsoft', when: '2024', area: 2, top: true, why: 'Where AI fits in a product, and where it does not' },
  { name: 'Professional Scrum Master I', by: 'Scrum.org', when: '2019', area: 0, top: true, why: 'Helping teams deliver' },
  { name: 'Azure Fundamentals', by: 'Microsoft', when: '2023', area: 2 },
  { name: 'Meta Data Analyst', by: 'Meta, on Coursera', when: '2024', area: 3, top: true, why: 'Analysis, from question to recommendation' },

  { name: 'Mortgage Banking Basics', by: 'Mortgage Bankers Association', when: '2023', area: 1 },
  { name: 'Loan Production Basics', by: 'Mortgage Bankers Association', when: '2023', area: 1 },
  { name: 'Loan Servicing Basics', by: 'Mortgage Bankers Association', when: '2023', area: 1 },
  { name: 'Funding, Warehousing, Shipping and Quality Control Basics', by: 'Mortgage Bankers Association', when: '2023', area: 1 },
  { name: 'Data Engineering, Big Data and Machine Learning on GCP', by: 'Google Cloud, on Coursera', when: '2022', area: 2 },
  { name: 'Preparing for Google Cloud Certification: Data Engineer', by: 'Google Cloud, on Coursera', when: '2021', area: 2 },
  { name: 'Smart Analytics, Machine Learning and AI on GCP', by: 'Google Cloud, on Coursera', when: '2021', area: 2 },
  { name: 'Building Batch Data Pipelines on GCP', by: 'Google Cloud, on Coursera', when: '2021', area: 2 },
  { name: 'Google Cloud Big Data and Machine Learning Fundamentals', by: 'Google Cloud, on Coursera', when: '2021', area: 2 },
  { name: 'Machine Learning', by: 'Stanford Online, on Coursera', when: '2019', area: 3 },
  { name: 'Design Thinking and Predictive Analytics for Data Products', by: 'UC San Diego, on Coursera', when: '2020', area: 3 },
  { name: 'Basic Data Processing and Visualization', by: 'UC San Diego, on Coursera', when: '2020', area: 3 },
  { name: 'Data Analysis Using PySpark', by: 'Coursera Project Network', when: '2021', area: 3 },
  { name: 'The Unix Workbench', by: 'Johns Hopkins University, on Coursera', when: '2020', area: 3 },
];
export const total = credentials.reduce((n, c) => n + (c.count ?? 1), 0);
/** How many were earned in each year, oldest first. '2024 to 2026' counts once in each of those years. */
export function perYear() {
  const tally = {};
  for (const c of credentials) {
    const ys = c.when.match(/\d{4}/g).map(Number);
    const list = / to /.test(c.when) ? Array.from({ length: ys[1] - ys[0] + 1 }, (_, k) => ys[0] + k) : ys;
    for (const y of list) tally[y] = (tally[y] ?? 0) + 1;
  }
  return Object.entries(tally).map(([y, n]) => [+y, n]).sort((a, b) => a[0] - b[0]);
}
