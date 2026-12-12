/** Shows the keys of the chosen phrase and position. They were calculated when the site was built. */

type Wallet = { phrase: string; keys: { private: string; public: string; addresses: Record<string, string> }[] };

export function initKeys(): void {
	const form = document.querySelector<HTMLFormElement>('[data-keys]');
	const data = document.getElementById('wallets')?.textContent;
	if (!form || !data) return;
	const wallets = JSON.parse(data) as Wallet[];
	const slots = [...document.querySelectorAll<HTMLElement>('[data-key]')];
	const reduced = matchMedia('(prefers-reduced-motion: reduce)');

	const show = () => {
		const picked = new FormData(form);
		const wallet = wallets[Number(picked.get('wallet'))];
		const { addresses, ...key } = wallet.keys[Number(picked.get('index'))];
		const values: Record<string, string> = { phrase: wallet.phrase, address: addresses.segwit, ...key, ...addresses };
		let order = 0;
		for (const el of slots) {
			const text = values[el.dataset.key ?? '']?.slice(Number(el.dataset.skip ?? 0));
			if (text === undefined || el.textContent === text) continue;
			el.textContent = text;
			// the change runs down the chain, in the order the values are derived
			if (!reduced.matches) el.animate({ opacity: [0, 1] }, { duration: 260, delay: 90 * order++, fill: 'backwards' });
		}
	};
	form.addEventListener('change', show);
}
