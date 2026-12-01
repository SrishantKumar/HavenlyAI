export const FONT_FAMILIES = {
  serifMedium: 'Fraunces_500Medium',
  serifSemiBold: 'Fraunces_600SemiBold',
  sansRegular: 'Figtree_400Regular',
  sansMedium: 'Figtree_500Medium',
  sansSemiBold: 'Figtree_600SemiBold',
} as const;

export const TYPE_SCALE = {
  display: {
    fontFamily: FONT_FAMILIES.serifMedium,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.4,
  },
  title: {
    fontFamily: FONT_FAMILIES.serifMedium,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.2,
  },
  headline: {
    fontFamily: FONT_FAMILIES.sansSemiBold,
    fontSize: 17,
    lineHeight: 24,
    letterSpacing: -0.1,
  },
  body: {
    fontFamily: FONT_FAMILIES.sansRegular,
    fontSize: 16,
    lineHeight: 24,
  },
  bodyMedium: {
    fontFamily: FONT_FAMILIES.sansMedium,
    fontSize: 16,
    lineHeight: 24,
  },
  caption: {
    fontFamily: FONT_FAMILIES.sansMedium,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.1,
  },
  captionRegular: {
    fontFamily: FONT_FAMILIES.sansRegular,
    fontSize: 13,
    lineHeight: 18,
  },
} as const;
