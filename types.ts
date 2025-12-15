export enum AnimeStyle {
  XIANXIA = 'Chinese Xianxia (古风仙侠)',
  CHINESE_MODERN = 'Chinese Animation (国漫)',
  GHIBLI = 'Ghibli Style (吉卜力)',
  AMERICAN_COMIC = 'American Comic (美漫)',
  CYBERPUNK = 'Cyberpunk (赛博朋克)',
  SHONEN = 'Shonen Manga (少年漫)',
  INK_WASH = 'Ink Wash Painting (水墨画)'
}

export enum AspectRatio {
  SQUARE = '1:1',
  LANDSCAPE = '16:9',
  PORTRAIT = '9:16',
  STANDARD = '4:3',
  TALL = '3:4'
}

export interface Character {
  name: string;
  role: string;
  personality: string;
  visualTraits: string;
  imageUrl?: string;
}

export interface Scene {
  id: number;
  title: string;
  visualDescription: string;
  narration: string;
  charactersInvolved: string[]; // Names of characters in this scene
  videoUrl?: string; // Generated video URL
}

export interface Story {
  title: string;
  synopsis: string;
  characters: Character[];
  scenes: Scene[];
  coverUrl?: string;
  style: AnimeStyle;
  aspectRatio: AspectRatio;
}

export interface GenerationState {
  isGeneratingStory: boolean;
  isGeneratingCover: boolean;
  generatingSceneIds: number[]; // List of scene IDs currently generating
  generatingCharacterIndices: number[]; // List of character indices currently generating images
}