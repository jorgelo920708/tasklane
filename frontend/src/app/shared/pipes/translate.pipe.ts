import { Pipe, PipeTransform } from '@angular/core';
import { translate, TranslationParameters } from '../../core/languages/translate';

@Pipe({ name: 'translate', standalone: true, pure: true })
export class TranslatePipe implements PipeTransform {
  transform(key: string, parameters?: TranslationParameters): string {
    return translate(key, parameters);
  }
}
