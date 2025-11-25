<script>
	export let discount;
	export let originalPrice;
	
	function formatPrice(price) {
		return new Intl.NumberFormat('pt-BR', {
			style: 'currency',
			currency: 'BRL'
		}).format(price);
	}
	
	$: finalPrice = originalPrice * (1 - discount.discount_percentage / 100);
	$: savings = originalPrice - finalPrice;
</script>

{#if discount}
	<div class="bg-green-50 border border-green-200 rounded-lg p-4 mb-4">
		<div class="flex items-center gap-2 mb-2">
			<span class="text-2xl">🎉</span>
			<span class="font-semibold text-green-700">
				Desconto de {discount.discount_percentage}% neste dia!
			</span>
		</div>
		<div class="text-sm text-gray-700">
			<div class="flex justify-between mb-1">
				<span>Preço original:</span>
				<span class="line-through">{formatPrice(originalPrice)}</span>
			</div>
			<div class="flex justify-between mb-1">
				<span>Desconto:</span>
				<span class="text-green-600">-{formatPrice(savings)}</span>
			</div>
			<div class="flex justify-between font-bold text-lg border-t pt-2 mt-2">
				<span>Preço final:</span>
				<span class="text-green-600">{formatPrice(finalPrice)}</span>
			</div>
		</div>
	</div>
{/if}
