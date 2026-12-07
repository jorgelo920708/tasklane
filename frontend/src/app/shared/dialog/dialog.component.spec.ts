import { TestBed } from '@angular/core/testing';
import { DialogComponent } from './dialog.component';
describe('DialogComponent', () => {
  function setup(busy = false) {
    TestBed.configureTestingModule({ imports: [DialogComponent] });
    const fixture = TestBed.createComponent(DialogComponent);
    fixture.componentRef.setInput('title', 'Create task');
    fixture.componentRef.setInput('busy', busy);
    fixture.detectChanges();
    return fixture;
  }
  it('opens a labeled native modal and closes on destruction', () => {
    const fixture = setup();
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
    expect(dialog.open).toBeTrue();
    expect(dialog.getAttribute('aria-labelledby')).toBe('dialog-title');
    expect(dialog.querySelector('h2')?.textContent).toContain('Create task');
    fixture.destroy();
    expect(dialog.open).toBeFalse();
  });
  it('emits a dismissal from the close button', () => {
    const fixture = setup();
    spyOn(fixture.componentInstance.dismissed, 'emit');
    fixture.nativeElement.querySelector('button').click();
    expect(fixture.componentInstance.dismissed.emit).toHaveBeenCalled();
  });
  it('handles Escape through the native cancel event', () => {
    const fixture = setup();
    spyOn(fixture.componentInstance.dismissed, 'emit');
    const event = new Event('cancel', { cancelable: true });
    fixture.nativeElement.querySelector('dialog').dispatchEvent(event);
    expect(event.defaultPrevented).toBeTrue();
    expect(fixture.componentInstance.dismissed.emit).toHaveBeenCalled();
  });
  it('prevents dismissal while saving', () => {
    const fixture = setup(true);
    spyOn(fixture.componentInstance.dismissed, 'emit');
    fixture.componentInstance.dismiss();
    fixture.nativeElement
      .querySelector('dialog')
      .dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(fixture.componentInstance.dismissed.emit).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('button').disabled).toBeTrue();
  });
  it('wraps Tab and Shift+Tab inside the modal', () => {
    const fixture = setup();
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
    const close: HTMLButtonElement = dialog.querySelector('button')!;
    const input = document.createElement('input');
    const secondInput = document.createElement('input');
    dialog.querySelector('.dialog__body')!.append(input, secondInput);
    close.focus();
    const backwards = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey: true,
      bubbles: true,
      cancelable: true,
    });
    close.dispatchEvent(backwards);
    expect(backwards.defaultPrevented).toBeTrue();
    expect(document.activeElement).toBe(secondInput);
    const forwards = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    secondInput.dispatchEvent(forwards);
    expect(forwards.defaultPrevented).toBeTrue();
    expect(document.activeElement).toBe(close);
    input.focus();
    const middle = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    input.dispatchEvent(middle);
    expect(middle.defaultPrevented).toBeFalse();
  });
  it('allows ordinary keys and handles a temporarily disabled dialog', () => {
    const fixture = setup(true);
    fixture.componentInstance.trapFocus(new KeyboardEvent('keydown', { key: 'Tab' }));
    const ordinary = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true });
    fixture.componentInstance.trapFocus(ordinary);
    expect(ordinary.defaultPrevented).toBeFalse();
  });
  it('restores the opening control after the dialog is destroyed', async () => {
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();
    const fixture = setup();
    expect(document.activeElement).not.toBe(trigger);
    fixture.destroy();
    await Promise.resolve();
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });
});
