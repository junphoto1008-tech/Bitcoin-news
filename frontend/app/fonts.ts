/**
 * Paperozi (Paperlogy) Font Configuration
 *
 * Font weights: 100, 200, 300, 400, 500, 600, 700, 800, 900
 * Font source: Project Noonnu (https://cdn.jsdelivr.net/gh/projectnoonnu/2408-3@1.0/)
 *
 * This font is the primary typeface for the Bitcoin News application.
 * Paperlogy is a modern Korean font designed for excellent readability.
 *
 * Font files should be placed in: public/fonts/Paperlogy-4.0/
 * Download from: https://github.com/ThatNight/FileStorage/tree/main/Paperlogy-4.0
 *
 * Alternative: Use Google Fonts CDN for Noto Sans KR as fallback
 */

import { Outfit, Noto_Sans_KR } from 'next/font/google'

/**
 * Primary font: Outfit (English) + Noto Sans KR (Korean)
 *
 * Using Google Fonts as immediate solution while local font files are being set up.
 * This provides excellent typography for both English and Korean content.
 */
export const paperlogy = Outfit({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-outfit',
  weight: ['300', '400', '500', '600', '700', '800'],
})

export const notoSansKR = Noto_Sans_KR({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-noto-sans-kr',
  weight: ['300', '400', '500', '600', '700', '900'],
})

/**
 * Font family configuration for the application
 * Combines fonts with system fallbacks for optimal rendering
 */
export const fontFamily = {
  sans: 'var(--font-outfit), var(--font-noto-sans-kr), -apple-system, BlinkMacSystemFont, "Apple SD Gothic Neo", "Pretendard", sans-serif',
  mono: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace',
}

/**
 * Instructions for using local Paperlogy font files:
 *
 * 1. Download Paperlogy font from:
 *    https://github.com/ThatNight/FileStorage/tree/main/Paperlogy-4.0
 *
 * 2. Place font files in: public/fonts/Paperlogy-4.0/
 *    - Paperlogy-4.0-Thin.ttf (100)
 *    - Paperlogy-4.0-ExtraLight.ttf (200)
 *    - Paperlogy-4.0-Light.ttf (300)
 *    - Paperlogy-4.0-Regular.ttf (400)
 *    - Paperlogy-4.0-Medium.ttf (500)
 *    - Paperlogy-4.0-SemiBold.ttf (600)
 *    - Paperlogy-4.0-Bold.ttf (700)
 *    - Paperlogy-4.0-ExtraBold.ttf (800)
 *    - Paperlogy-4.0-Black.ttf (900)
 *
 * 3. Update globals.css with @font-face declarations
 *
 * 4. Replace this file with localFont implementation:
 *    import localFont from 'next/font/local'
 *    export const paperlogy = localFont({ src: './path-to-font.ttf', ... })
 */
