export interface PrintLinkListUpdateDetail {
	/** Number of unique destinations after this completed operation. */
	destinations: number;
	/** Number of numbered source occurrences after this completed operation. */
	references: number;
}

export type PrintLinkListErrorType = 'invalid-target' | 'target-not-found';

export interface PrintLinkListErrorDetail {
	message: string;
	selector: string;
	type: PrintLinkListErrorType;
}

export class PrintLinkListElement extends HTMLElement {
	static readonly observedAttributes: string[];

	constructor();

	connectedCallback(): void;
	disconnectedCallback(): void;
	attributeChangedCallback(
		name: string,
		oldValue: string | null,
		newValue: string | null,
	): void;

	/** Effective selector; missing or empty attributes use "main". Nullish assignments remove it. */
	get target(): string;
	set target(value: string | null | undefined);

	/** Effective heading; missing or empty attributes use "Links". Live changes do not emit an update. */
	get heading(): string;
	set heading(value: string | null | undefined);

	/** Effective citation prefix; an empty string suppresses it. Nullish assignments restore "Source". */
	get labelSource(): string;
	set labelSource(value: string | null | undefined);

	/**
	 * Synchronously rebuild the markers and destination list, even when detached.
	 * Emits update after success, or error after clearing output on target failure.
	 * Prefer connected hosts for browser-managed disconnection cleanup.
	 * @returns Whether the configured target was found and processed.
	 */
	refresh(): boolean;

	addEventListener(
		type: 'print-link-list:update',
		listener: (
			this: PrintLinkListElement,
			event: CustomEvent<PrintLinkListUpdateDetail>,
		) => void,
		options?: boolean | AddEventListenerOptions,
	): void;
	addEventListener(
		type: 'print-link-list:error',
		listener: (
			this: PrintLinkListElement,
			event: CustomEvent<PrintLinkListErrorDetail>,
		) => void,
		options?: boolean | AddEventListenerOptions,
	): void;
	addEventListener(
		type: string,
		listener: EventListenerOrEventListenerObject,
		options?: boolean | AddEventListenerOptions,
	): void;
}

declare global {
	interface HTMLElementTagNameMap {
		'print-link-list': PrintLinkListElement;
	}
}
