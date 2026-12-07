import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnDestroy,
  Output,
  ViewChild,
} from '@angular/core';
import { UpperCasePipe } from '@angular/common';
import { TranslatePipe } from '../pipes/translate.pipe';

@Component({
  selector: 'app-dialog',
  standalone: true,
  imports: [TranslatePipe, UpperCasePipe],
  templateUrl: './dialog.component.html',
  styleUrl: './dialog.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogComponent implements AfterViewInit, OnDestroy {
  @Input({ required: true }) title = '';
  @Input() busy = false;
  @Output() readonly dismissed = new EventEmitter<void>();
  @ViewChild('dialog', { static: true }) private readonly dialog!: ElementRef<HTMLDialogElement>;
  private previousFocus: HTMLElement | null = null;
  ngAfterViewInit() {
    const focused = this.dialog.nativeElement.ownerDocument.activeElement;
    this.previousFocus = focused instanceof HTMLElement ? focused : null;
    this.dialog.nativeElement.showModal();
  }
  ngOnDestroy() {
    this.dialog.nativeElement.close();
    const previousFocus = this.previousFocus;
    queueMicrotask(() => {
      if (previousFocus?.isConnected) previousFocus.focus();
    });
  }
  trapFocus(event: KeyboardEvent) {
    if (event.key !== 'Tab') return;
    const element = this.dialog.nativeElement;
    const controls = Array.from(
      element.querySelectorAll<HTMLElement>(
        'button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])',
      ),
    ).filter((control) => control.getClientRects().length > 0);
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (!first || !last) return;
    const focused = element.ownerDocument.activeElement;
    if (event.shiftKey && focused === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && focused === last) {
      event.preventDefault();
      first.focus();
    }
  }
  dismiss() {
    if (!this.busy) this.dismissed.emit();
  }
  cancel(event: Event) {
    event.preventDefault();
    this.dismiss();
  }
}
