import { AnimeStyle, AspectRatio } from './types';

export const STYLE_PROMPTS: Record<AnimeStyle, string> = {
  [AnimeStyle.XIANXIA]: "Chinese Xianxia style, ethereal atmosphere, traditional Hanfu robes, floating islands, mystical qi energy, elegant brushwork, ancient chinese fantasy aesthetics",
  [AnimeStyle.CHINESE_MODERN]: "High quality Chinese 3D animation style (Donghua), sharp details, vibrant colors, cinematic lighting, cel-shaded 3D look",
  [AnimeStyle.GHIBLI]: "Studio Ghibli style, hand-painted backgrounds, watercolor textures, whimsical, lush nature, hayao miyazaki art style, soft lighting",
  [AnimeStyle.AMERICAN_COMIC]: "American comic book style, bold outlines, vibrant colors, dynamic shading, marvel/dc animation style, western heroic aesthetics",
  [AnimeStyle.CYBERPUNK]: "Cyberpunk anime style, neon lights, rainy streets, high-tech cybernetics, dystopian atmosphere, glitch effects, futuristic city",
  [AnimeStyle.SHONEN]: "Classic Shonen anime style, sharp eyes, spiky hair, dynamic action lines, intense expressions, vivid energy effects",
  [AnimeStyle.INK_WASH]: "Traditional Chinese Ink Wash painting style, black and white with subtle colors, artistic, fluid motion, sumi-e aesthetic"
};

export const ASPECT_RATIOS: AspectRatio[] = [
  AspectRatio.LANDSCAPE,
  AspectRatio.PORTRAIT,
  AspectRatio.SQUARE,
  AspectRatio.STANDARD,
  AspectRatio.TALL
];

export const MOCK_IMAGE = "https://picsum.photos/800/450";