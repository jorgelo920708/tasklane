import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { translate } from './app/core/languages/translate';

document.title = translate('common.appName');

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
