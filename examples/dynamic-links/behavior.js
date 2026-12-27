export function mount(root) {
	const content = root.querySelector('.dynamic-content');
	const template = root.querySelector('#additional-link');
	const output = root.querySelector('#added-count');
	const add = root.querySelector('#add-link');
	const printButtons = [...root.querySelectorAll('[data-print]')];
	const actions = [...root.querySelectorAll('.actions')];
	const view = (root.ownerDocument || root).defaultView;
	let count = Number(output.textContent);
	let active = true;
	const addLink = () => {
		content.append(template.content.cloneNode(true));
		output.textContent = String(++count);
	};
	const print = () => view.print();
	add.addEventListener('click', addLink);
	for (const button of printButtons) button.addEventListener('click', print);
	view.customElements.whenDefined('print-link-list').then(() => {
		if (active) for (const group of actions) group.hidden = false;
	});
	return () => {
		active = false;
		add.removeEventListener('click', addLink);
		for (const button of printButtons)
			button.removeEventListener('click', print);
	};
}
