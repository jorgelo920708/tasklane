import assert from 'node:assert/strict';
import { Page } from 'playwright';
export class TaskLanePage {
  constructor(
    readonly page: Page,
    readonly baseUrl: string,
  ) {}
  async register(email: string, password: string) {
    await this.page.goto(this.baseUrl + '/register');
    await this.page.getByLabel('Name', { exact: true }).fill('Cucumber User');
    await this.page.getByLabel('Email', { exact: true }).fill(email);
    await this.page.getByLabel('Password', { exact: true }).fill(password);
    await this.page.getByRole('button', { name: 'Register', exact: true }).click();
    await this.page.waitForURL('**/tasks');
    await this.page.getByText('No tasks found', { exact: true }).waitFor();
  }
  async create(title: string) {
    await this.page.getByRole('button', { name: 'Create task', exact: true }).click();
    await this.page.getByRole('dialog', { name: 'Create task', exact: true }).waitFor();
    assert.equal(this.page.url(), this.baseUrl + '/tasks');
    await this.page.getByLabel('Title', { exact: true }).fill(title);
    await this.page
      .getByLabel('Description (optional)', { exact: true })
      .fill('Calendar date preserved');
    await this.page.getByLabel('Due date', { exact: true }).fill('2024-02-29');
    await this.page.getByRole('button', { name: 'Save task', exact: true }).click();
    await this.page.getByRole('dialog').waitFor({ state: 'hidden' });
    assert.equal(this.page.url(), this.baseUrl + '/tasks');
    await this.page.getByRole('button', { name: title, exact: true }).waitFor();
  }
  async login(email: string, password: string) {
    await this.page.goto(this.baseUrl + '/login');
    await this.page.getByLabel('Email', { exact: true }).fill(email);
    await this.page.getByLabel('Password', { exact: true }).fill(password);
    await this.page.getByRole('button', { name: 'Log in', exact: true }).click();
    await this.page.waitForURL('**/tasks');
  }
  async openActions(title: string) {
    await this.taskRow(title)
      .getByLabel('More actions for ' + title, { exact: true })
      .click();
  }
  taskRow(title: string) {
    return this.page
      .locator('tbody tr')
      .filter({ has: this.page.getByRole('button', { name: title, exact: true }) });
  }
}
