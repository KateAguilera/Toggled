import type { PostRenderInput } from './types.ts';
import { renderEditorialMinimalFloat } from './families/editorial-minimal/float.ts';
import { renderEditorialMinimalBottomStrip } from './families/editorial-minimal/bottom-strip.ts';
import { renderEditorialMinimalAnnouncement } from './families/editorial-minimal/announcement.ts';
import { renderEditorialMinimalDuo } from './families/editorial-minimal/duo.ts';
import { renderBoldPromoFloat } from './families/bold-promo/float.ts';
import { renderBoldPromoBottomStrip } from './families/bold-promo/bottom-strip.ts';
import { renderBoldPromoAnnouncement } from './families/bold-promo/announcement.ts';
import { renderBoldPromoDuo } from './families/bold-promo/duo.ts';
import { renderCoolGirlFloat } from './families/cool-girl/float.ts';
import { renderCoolGirlBottomStrip } from './families/cool-girl/bottom-strip.ts';
import { renderCoolGirlAnnouncement } from './families/cool-girl/announcement.ts';
import { renderCoolGirlDuo } from './families/cool-girl/duo.ts';

export function renderPostV1(input: PostRenderInput): string {
  const { family, template } = input.config;
  switch (`${family}-${template}`) {
    case 'editorial-minimal-float':
      return renderEditorialMinimalFloat(input);
    case 'editorial-minimal-bottom-strip':
      return renderEditorialMinimalBottomStrip(input);
    case 'editorial-minimal-announcement':
      return renderEditorialMinimalAnnouncement(input);
    case 'editorial-minimal-duo':
      return renderEditorialMinimalDuo(input);
    case 'bold-promo-float':
      return renderBoldPromoFloat(input);
    case 'bold-promo-bottom-strip':
      return renderBoldPromoBottomStrip(input);
    case 'bold-promo-announcement':
      return renderBoldPromoAnnouncement(input);
    case 'bold-promo-duo':
      return renderBoldPromoDuo(input);
    case 'cool-girl-float':
      return renderCoolGirlFloat(input);
    case 'cool-girl-bottom-strip':
      return renderCoolGirlBottomStrip(input);
    case 'cool-girl-announcement':
      return renderCoolGirlAnnouncement(input);
    case 'cool-girl-duo':
      return renderCoolGirlDuo(input);
    default:
      return renderBoldPromoFloat(input);
  }
}
