export const SITE_CONFIG = {
  title: 'Gemini 生態系與開發實戰',
  subtitle: '互動式雲端學習平台',
  shortBrand: 'Gemini Dev Lab',
  sdkBadge: 'google-genai SDK',
  githubUser: 'ianian42900',
  repoName: 'gemini-lab',
  branch: 'main',
  aiStudioUrl: 'https://aistudio.google.com/',
  notebookLmUrl: 'https://notebooklm.google.com/',
  sdkDocsUrl: 'https://googleapis.github.io/python-genai/',
} as const;

export function getColabUrl(notebookFile: string): string {
  return `https://colab.research.google.com/github/${SITE_CONFIG.githubUser}/${SITE_CONFIG.repoName}/blob/${SITE_CONFIG.branch}/notebooks/${notebookFile}`;
}

export function getGithubRepoUrl(): string {
  return `https://github.com/${SITE_CONFIG.githubUser}/${SITE_CONFIG.repoName}`;
}

export function getGithubFileUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  return `https://github.com/${SITE_CONFIG.githubUser}/${SITE_CONFIG.repoName}/blob/${SITE_CONFIG.branch}/${clean}`;
}
