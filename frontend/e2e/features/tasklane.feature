Feature: Personal task management
 Scenario: Registration, CRUD, completion, reopening, reload, and deletion
  Given I have registered an independent account
  When I create a calendar-dated task
  Then I can view and edit the task
  And I can complete and reopen it
  And reloading preserves the task
  And canceling deletion preserves it
  And confirming deletion removes it
  And I can log out and log in again

 Scenario: Invalid forms and recovery from a failed request
  Given I have registered an independent account
  Then an invalid task form prevents submission
  And a failed list request offers recovery

 Scenario: Isolation between independently registered users
  Given I have registered an independent account
  When I create a calendar-dated task
  Then another user cannot read or mutate it

 Scenario: Small screen task flow
  Given I have registered an independent account
  When I use a narrow screen
  And I create a calendar-dated task
  Then the page fits without horizontal scrolling

 Scenario: Search and status filters
  Given I have registered an independent account
  When I create a calendar-dated task
  Then search and status filters show the matching tasks

 Scenario: A keyboard-accessible modal keeps the list in place
  Given I have registered an independent account
  When I open the task creation dialog
  Then Escape closes it and restores focus

 Scenario: Intuitive row controls remain keyboard accessible
  Given I have registered an independent account
  When I create a calendar-dated task
  Then the row actions work with the keyboard

 Scenario: Interactive API documentation supports JWT and writes
  Then Swagger UI can authorize and execute a protected API request

 @session
 Scenario: Secure session refresh and in-memory access tokens
  Given I have registered an independent account
  When I create a calendar-dated task
  Then the browser renews access without storing credentials in web storage
  And reloading preserves the task
  And logout ends restoration and a new login works

 @session
 Scenario: Anonymous session restoration does not produce failed authentication requests
  Then a missing or stale session opens login without authentication errors

 @session
 Scenario: Concurrent tabs restore the same session safely
  Given I have registered an independent account
  When I create a calendar-dated task
  Then concurrent tabs restore the same authenticated account
