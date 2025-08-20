// @ts-check
import config from './config.js'

export function randomInt(max = 0) {
  return Math.floor(Math.random() * Math.floor(max + 1))
}

export function getLanguagePreset() {
  const { translationPresets = [], languages, translationChainLength } = config
  if (translationPresets.length > 0) {
    return translationPresets[randomInt(translationPresets.length - 1)]
  }

  const randomLanguages = Array.from(
    { length: translationChainLength },
    () => languages[randomInt(languages.length - 1)],
  )

  return ['en', ...randomLanguages, 'en']
}
