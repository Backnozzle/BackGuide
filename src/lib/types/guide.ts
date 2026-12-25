export interface GuideSection {
  title: string;
  html: string;
  markdown: string;
}

export interface ParsedGuide {
  id: string;
  title: string;
  author: string;
  game: string;
  sourceUrl: string;
  sections: GuideSection[];
  markdown: string;
  updatedAt?: string;
}
