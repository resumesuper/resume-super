// Static WOFF faces for subsetting, loaded only by the on-demand PDF module.
import inter400Normal from '@fontsource/inter/files/inter-latin-400-normal.woff?url'
import inter400Italic from '@fontsource/inter/files/inter-latin-400-italic.woff?url'
import inter500Normal from '@fontsource/inter/files/inter-latin-500-normal.woff?url'
import inter500Italic from '@fontsource/inter/files/inter-latin-500-italic.woff?url'
import inter600Normal from '@fontsource/inter/files/inter-latin-600-normal.woff?url'
import inter600Italic from '@fontsource/inter/files/inter-latin-600-italic.woff?url'
import inter700Normal from '@fontsource/inter/files/inter-latin-700-normal.woff?url'
import inter700Italic from '@fontsource/inter/files/inter-latin-700-italic.woff?url'
import serif400Normal from '@fontsource/source-serif-4/files/source-serif-4-latin-400-normal.woff?url'
import serif400Italic from '@fontsource/source-serif-4/files/source-serif-4-latin-400-italic.woff?url'
import serif500Normal from '@fontsource/source-serif-4/files/source-serif-4-latin-500-normal.woff?url'
import serif500Italic from '@fontsource/source-serif-4/files/source-serif-4-latin-500-italic.woff?url'
import serif600Normal from '@fontsource/source-serif-4/files/source-serif-4-latin-600-normal.woff?url'
import serif600Italic from '@fontsource/source-serif-4/files/source-serif-4-latin-600-italic.woff?url'
import serif700Normal from '@fontsource/source-serif-4/files/source-serif-4-latin-700-normal.woff?url'
import serif700Italic from '@fontsource/source-serif-4/files/source-serif-4-latin-700-italic.woff?url'

export const sources: Record<string, string> = {
  'inter-400-normal': inter400Normal,
  'inter-400-italic': inter400Italic,
  'inter-500-normal': inter500Normal,
  'inter-500-italic': inter500Italic,
  'inter-600-normal': inter600Normal,
  'inter-600-italic': inter600Italic,
  'inter-700-normal': inter700Normal,
  'inter-700-italic': inter700Italic,
  'serif-400-normal': serif400Normal,
  'serif-400-italic': serif400Italic,
  'serif-500-normal': serif500Normal,
  'serif-500-italic': serif500Italic,
  'serif-600-normal': serif600Normal,
  'serif-600-italic': serif600Italic,
  'serif-700-normal': serif700Normal,
  'serif-700-italic': serif700Italic,
}
