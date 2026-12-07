import {
  After,
  Before,
  IWorldOptions,
  World,
  setWorldConstructor,
  setDefaultTimeout,
  Status,
} from '@cucumber/cucumber';
import { Browser, BrowserContext, Page, chromium } from 'playwright';
import { TaskLanePage } from '../pages/tasklane.page';
export class TaskLaneWorld extends World {
  browser!: Browser;
  context!: BrowserContext;
  page!: Page;
  application!: TaskLanePage;
  email = '';
  password = 'CucumberPassword123!';
  taskId = '';
  title = '';
  constructor(options: IWorldOptions) {
    super(options);
  }
}
setWorldConstructor(TaskLaneWorld);
setDefaultTimeout(30000);
Before(async function (this: TaskLaneWorld) {
  this.browser = await chromium.launch({ headless: true });
  this.context = await this.browser.newContext({ viewport: { width: 1280, height: 900 } });
  this.page = await this.context.newPage();
  this.application = new TaskLanePage(this.page, this.parameters['baseUrl']);
});
After(async function (this: TaskLaneWorld, scenario) {
  if (scenario.result?.status === Status.FAILED)
    await this.attach(await this.page.screenshot({ fullPage: true }), 'image/png');
  await this.context.close();
  await this.browser.close();
});
