import { Given, When, Then } from '@cucumber/cucumber';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { TaskLaneWorld } from '../support/world';
Given('I have registered an independent account', async function (this: TaskLaneWorld) {
  this.email = `e2e-${randomUUID()}@example.test`;
  await this.application.register(this.email, this.password);
});
When('I create a calendar-dated task', async function (this: TaskLaneWorld) {
  this.title = `Calendar task ${randomUUID()}`;
  await this.application.create(this.title);
  this.taskId = (await this.application.taskRow(this.title).getAttribute('data-task-id')) ?? '';
});
Then('I can view and edit the task', async function (this: TaskLaneWorld) {
  await this.page.getByRole('button', { name: this.title, exact: true }).click();
  await this.page.getByRole('heading', { name: this.title, exact: true }).waitFor();
  const dueDate = this.page.getByRole('dialog').locator('time');
  assert.equal(await dueDate.innerText(), 'Feb 29, 2024');
  assert.equal(await dueDate.getAttribute('datetime'), '2024-02-29');
  await this.page.getByRole('button', { name: 'Edit task', exact: true }).click();
  this.title += ' edited';
  await this.page.getByLabel('Title', { exact: true }).fill(this.title);
  await this.page.getByRole('button', { name: 'Save task', exact: true }).click();
  await this.page.getByRole('dialog').waitFor({ state: 'hidden' });
  assert.equal(this.page.url(), this.application.baseUrl + '/tasks');
  await this.application.taskRow(this.title).waitFor();
});
Then('I can complete and reopen it', async function (this: TaskLaneWorld) {
  await this.application
    .taskRow(this.title)
    .getByRole('checkbox', { name: 'Complete ' + this.title, exact: true })
    .click();
  await this.application.taskRow(this.title).getByText('Completed', { exact: true }).waitFor();
  await this.application
    .taskRow(this.title)
    .getByRole('checkbox', { name: 'Reopen ' + this.title, exact: true })
    .click();
  await this.application.taskRow(this.title).getByText('Pending', { exact: true }).waitFor();
});
Then('reloading preserves the task', async function (this: TaskLaneWorld) {
  const restored = this.page.waitForResponse((response) =>
    response.url().endsWith('/api/accounts/restore'),
  );
  await this.page.reload();
  assert.equal((await restored).status(), 200);
  await this.application.taskRow(this.title).waitFor();
  assert.equal(
    await this.application.taskRow(this.title).locator('time').getAttribute('datetime'),
    '2024-02-29',
  );
});
Then('canceling deletion preserves it', async function (this: TaskLaneWorld) {
  await this.application.openActions(this.title);
  await this.application
    .taskRow(this.title)
    .getByRole('button', { name: 'Delete', exact: true })
    .click();
  await this.page.getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.equal(await this.application.taskRow(this.title).count(), 1);
});
Then('confirming deletion removes it', async function (this: TaskLaneWorld) {
  await this.application.openActions(this.title);
  await this.application
    .taskRow(this.title)
    .getByRole('button', { name: 'Delete', exact: true })
    .click();
  await this.page.getByRole('button', { name: 'Delete permanently', exact: true }).click();
  await this.page.getByText('Task deleted.', { exact: true }).waitFor();
  assert.equal(await this.application.taskRow(this.title).count(), 0);
});
Then('I can log out and log in again', async function (this: TaskLaneWorld) {
  await this.page.getByRole('button', { name: 'Log out', exact: true }).click();
  await this.page.waitForURL('**/login');
  await this.application.login(this.email, this.password);
  await this.page.getByRole('heading', { name: 'My tasks', exact: true }).waitFor();
});
Then('an invalid task form prevents submission', async function (this: TaskLaneWorld) {
  await this.page.getByRole('button', { name: 'Create task', exact: true }).click();
  await this.page.getByRole('button', { name: 'Save task', exact: true }).click();
  await this.page.getByText('Choose a due date.', { exact: true }).waitFor();
  await this.page.getByRole('button', { name: 'Cancel', exact: true }).click();
});
Then('a failed list request offers recovery', async function (this: TaskLaneWorld) {
  await this.page.route('**/api/tasks*', (route) => route.abort());
  await this.page.reload();
  await this.page.getByRole('button', { name: 'Try again', exact: true }).waitFor();
  await this.page.unroute('**/api/tasks*');
  await this.page.getByRole('button', { name: 'Try again', exact: true }).click();
  await this.page.getByText('No tasks found', { exact: true }).waitFor();
});
Then('another user cannot read or mutate it', async function (this: TaskLaneWorld) {
  const other = await this.browser.newContext();
  try {
    const response = await other.request.post(this.application.baseUrl + '/api/accounts/register', {
      headers: { 'X-TaskLane-Request': '1' },
      data: {
        name: 'Other User',
        email: `other-${randomUUID()}@example.test`,
        password: this.password,
      },
    });
    assert.equal(response.status(), 201);
    const authentication = (await response.json()) as { accessToken: string };
    const headers = {
      Authorization: 'Bearer ' + authentication.accessToken,
      'X-TaskLane-Request': '1',
    };
    const address = this.application.baseUrl + '/api/tasks/' + this.taskId;
    assert.equal((await other.request.get(address, { headers })).status(), 404);
    assert.equal(
      (
        await other.request.put(address, {
          headers,
          data: { title: 'Stolen', status: 'completed', due_date: '2026-12-31' },
        })
      ).status(),
      404,
    );
    assert.equal((await other.request.delete(address, { headers })).status(), 404);
    assert.deepEqual(
      await (await other.request.get(this.application.baseUrl + '/api/tasks', { headers })).json(),
      [],
    );
  } finally {
    await other.close();
  }
});
When('I use a narrow screen', async function (this: TaskLaneWorld) {
  await this.page.setViewportSize({ width: 375, height: 812 });
});
Then('the page fits without horizontal scrolling', async function (this: TaskLaneWorld) {
  assert.equal(
    await this.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    true,
  );
});

Then('search and status filters show the matching tasks', async function (this: TaskLaneWorld) {
  await this.page.getByLabel('Status', { exact: true }).selectOption('completed');
  await this.page.getByText('No tasks found', { exact: true }).waitFor();
  await this.page.getByLabel('Status', { exact: true }).selectOption('pending');
  await this.application.taskRow(this.title).waitFor();
  await this.page.getByLabel('Search title', { exact: true }).fill('no matching title');
  await this.page.getByText('No tasks found', { exact: true }).waitFor();
  await this.page.getByLabel('Search title', { exact: true }).fill('Calendar');
  await this.application.taskRow(this.title).waitFor();
});

When('I open the task creation dialog', async function (this: TaskLaneWorld) {
  await this.page.getByRole('button', { name: 'Create task', exact: true }).click();
  await this.page.getByRole('dialog', { name: 'Create task', exact: true }).waitFor();
  assert.equal(this.page.url(), this.application.baseUrl + '/tasks');
});
Then('Escape closes it and restores focus', async function (this: TaskLaneWorld) {
  const dialog = this.page.getByRole('dialog', { name: 'Create task', exact: true });
  assert.equal(await dialog.evaluate((element) => element.contains(document.activeElement)), true);
  await dialog.getByRole('button', { name: 'Save task', exact: true }).focus();
  await this.page.keyboard.press('Tab');
  assert.equal(await dialog.evaluate((element) => element.contains(document.activeElement)), true);
  await this.page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'hidden' });
  assert.equal(this.page.url(), this.application.baseUrl + '/tasks');
  assert.equal(
    await this.page
      .getByRole('button', { name: 'Create task', exact: true })
      .evaluate((element) => element === document.activeElement),
    true,
  );
});

Then('the row actions work with the keyboard', async function (this: TaskLaneWorld) {
  const summary = this.application
    .taskRow(this.title)
    .getByLabel('More actions for ' + this.title, { exact: true });
  await summary.focus();
  await this.page.keyboard.press('Enter');
  await this.application
    .taskRow(this.title)
    .getByRole('button', { name: 'Edit', exact: true })
    .waitFor();
  await this.page.keyboard.press('Escape');
  assert.equal(
    await this.application.taskRow(this.title).locator('details').getAttribute('open'),
    null,
  );
  assert.equal(await summary.evaluate((element) => element === document.activeElement), true);
  await summary.click();
  await this.application
    .taskRow(this.title)
    .getByRole('button', { name: 'Edit', exact: true })
    .click();
  await this.page.getByRole('dialog', { name: 'Edit task', exact: true }).waitFor();
  await this.page.getByRole('button', { name: 'Cancel', exact: true }).click();
  assert.equal(this.page.url(), this.application.baseUrl + '/tasks');
});

Then(
  'Swagger UI can authorize and execute a protected API request',
  async function (this: TaskLaneWorld) {
    const email = 'swagger-' + randomUUID() + '@example.test';
    const registration = await this.page.request.post(
      this.application.baseUrl + '/api/accounts/register',
      {
        headers: { 'X-TaskLane-Request': '1' },
        data: { name: 'Swagger Reviewer', email, password: this.password },
      },
    );
    assert.equal(registration.status(), 201);
    const authentication = (await registration.json()) as { accessToken: string };
    await this.page.goto(this.application.baseUrl + '/swagger');
    await this.page.getByRole('heading', { name: 'TaskLane REST API' }).waitFor();
    await this.page.locator('.auth-wrapper .authorize').click();
    await this.page.locator('.auth-container input').fill(authentication.accessToken);
    await this.page.locator('.auth-container button.authorize').click();
    await this.page.locator('.auth-container button.btn-done').click();
    const operation = this.page.locator('.opblock-post').filter({
      has: this.page.locator('.opblock-summary-path').filter({ hasText: /^\/api\/tasks$/ }),
    });
    await operation.locator('.opblock-summary').click();
    await operation.getByRole('button', { name: 'Try it out' }).click();
    await operation.locator('textarea').fill(
      JSON.stringify({
        title: 'Swagger verification',
        description: 'Created through API documentation',
        due_date: '2027-01-01',
      }),
    );
    const responsePromise = this.page.waitForResponse(
      (response) => response.url().endsWith('/api/tasks') && response.request().method() === 'POST',
    );
    await operation.getByRole('button', { name: 'Execute', exact: true }).click();
    const response = await responsePromise;
    assert.equal(response.status(), 201);
  },
);

Then(
  'the browser renews access without storing credentials in web storage',
  async function (this: TaskLaneWorld) {
    const cookies = await this.context.cookies(this.application.baseUrl + '/api/accounts/refresh');
    const refresh = cookies.find((cookie) => cookie.name === 'tasklane_refresh');
    assert.ok(refresh?.httpOnly);
    assert.equal(refresh.sameSite, 'Strict');
    if (this.application.baseUrl.startsWith('https:')) assert.equal(refresh.secure, true);
    assert.equal(
      await this.page.evaluate(
        () =>
          localStorage.getItem('tasklane_access_token') === null &&
          sessionStorage.getItem('tasklane_access_token') === null,
      ),
      true,
    );
    const matcher = '**/api/tasks?*';
    await this.page.route(
      matcher,
      (route) => {
        const headers = { ...route.request().headers() };
        delete headers['authorization'];
        return route.continue({ headers });
      },
      { times: 1 },
    );
    const refreshed = this.page.waitForResponse(
      (response) => response.url().endsWith('/api/accounts/refresh') && response.status() === 200,
    );
    await this.page.getByLabel('Search title', { exact: true }).fill('no matching title');
    await refreshed;
    await this.page.getByText('No tasks found', { exact: true }).waitFor();
    assert.equal(this.page.url(), this.application.baseUrl + '/tasks');
    await this.page.getByLabel('Search title', { exact: true }).fill('Calendar');
    await this.application.taskRow(this.title).waitFor();
  },
);

Then('logout ends restoration and a new login works', async function (this: TaskLaneWorld) {
  await this.page.getByRole('button', { name: 'Log out', exact: true }).click();
  await this.page.waitForURL('**/login');
  const restored = this.page.waitForResponse((response) =>
    response.url().endsWith('/api/accounts/restore'),
  );
  await this.page.goto(this.application.baseUrl + '/tasks');
  assert.equal((await restored).status(), 204);
  await this.page.waitForURL('**/login');
  const cookies = await this.context.cookies(this.application.baseUrl + '/api/accounts/restore');
  assert.equal(
    cookies.some((cookie) => cookie.name === 'tasklane_refresh'),
    false,
  );
  await this.application.login(this.email, this.password);
  await this.application.taskRow(this.title).waitFor();
});

Then(
  'concurrent tabs restore the same authenticated account',
  async function (this: TaskLaneWorld) {
    const other = await this.context.newPage();
    const restoredStatuses: number[] = [];
    this.context.on('response', (response) => {
      if (response.url().endsWith('/api/accounts/restore'))
        restoredStatuses.push(response.status());
    });
    try {
      await Promise.all([this.page.reload(), other.goto(this.application.baseUrl + '/tasks')]);
      await Promise.all([
        this.application.taskRow(this.title).waitFor(),
        other.getByRole('button', { name: this.title, exact: true }).waitFor(),
      ]);
      assert.equal(this.page.url(), this.application.baseUrl + '/tasks');
      assert.equal(other.url(), this.application.baseUrl + '/tasks');
      assert.deepEqual(restoredStatuses, [200, 200]);
    } finally {
      await other.close();
    }
  },
);

Then(
  'a missing or stale session opens login without authentication errors',
  async function (this: TaskLaneWorld) {
    const authFailures: number[] = [];
    const consoleErrors: string[] = [];
    const refreshRequests: string[] = [];
    this.page.on('response', (response) => {
      if (/\/api\/accounts\/(restore|refresh)$/.test(response.url()) && !response.ok())
        authFailures.push(response.status());
    });
    this.page.on('request', (request) => {
      if (request.url().endsWith('/api/accounts/refresh')) refreshRequests.push(request.url());
    });
    this.page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    for (const staleCookie of [false, true]) {
      if (staleCookie)
        await this.context.addCookies([
          {
            name: 'tasklane_refresh',
            value: 'invalid',
            domain: new URL(this.application.baseUrl).hostname,
            path: '/api/accounts',
            httpOnly: true,
            secure: this.application.baseUrl.startsWith('https:'),
            sameSite: 'Strict',
          },
        ]);
      const restored = this.page.waitForResponse((response) =>
        response.url().endsWith('/api/accounts/restore'),
      );
      await this.page.goto(this.application.baseUrl + '/tasks');
      assert.equal((await restored).status(), 204);
      await this.page.waitForURL('**/login');
      await this.page.getByRole('heading', { name: 'Welcome back.', exact: true }).waitFor();
      const cookies = await this.context.cookies(
        this.application.baseUrl + '/api/accounts/restore',
      );
      assert.equal(
        cookies.some((cookie) => cookie.name === 'tasklane_refresh'),
        false,
      );
    }
    assert.deepEqual(authFailures, []);
    assert.deepEqual(refreshRequests, []);
    assert.deepEqual(consoleErrors, []);
  },
);
