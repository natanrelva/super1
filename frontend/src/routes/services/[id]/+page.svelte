<script>
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import { auth } from '$lib/stores/auth';
	import { api } from '$lib/api';
	import { goto } from '$app/navigation';
	import ReviewsList from '$lib/components/ReviewsList.svelte';

	let service = null;
	let loading = true;
	let error = '';
	
	// Booking state
	let selectedVariation = null;
	let selectedDate = '';
	let availableSlots = [];
	let selectedSlot = null;
	let bookingLoading = false;
	let bookingError = '';
	let bookingSuccess = false;
	let currentDiscount = null;

	$: serviceId = $page.params.id;

	onMount(async () => {
		await loadService();
		// Set minimum date to today
		const today = new Date().toISOString().split('T')[0];
		selectedDate = today;
	});

	async function loadService() {
		loading = true;
		try {
			const response = await api.get(`/services/${serviceId}`);
			service = response.service;
			if (service.variations && service.variations.length > 0) {
				selectedVariation = service.variations[0];
			}
		} catch (err) {
			error = err.message;
		} finally {
			loading = false;
		}
	}

	async function loadAvailableSlots() {
		if (!selectedVariation || !selectedDate) return;
		
		try {
			const response = await api.get(
				`/services/${serviceId}/available-slots?variation_id=${selectedVariation.id}&date=${selectedDate}`
			);
			availableSlots = response.slots;
			selectedSlot = null;
		} catch (err) {
			console.error('Error loading slots:', err);
			availableSlots = [];
		}
	}

	$: if (selectedVariation && selectedDate) {
		loadAvailableSlots();
		loadDiscount();
	}

	async function loadDiscount() {
		if (!selectedDate) return;
		
		try {
			const response = await api.get(
				`/services/${serviceId}/discount-for-date?date=${selectedDate}`
			);
			currentDiscount = response.discount;
		} catch (err) {
			currentDiscount = null;
		}
	}

	async function handleBooking() {
		if (!$auth.user) {
			goto('/login');
			return;
		}

		if (!selectedSlot) {
			bookingError = 'Selecione um horário';
			return;
		}

		bookingLoading = true;
		bookingError = '';

		try {
			await api.post('/bookings', {
				service_variation_id: selectedVariation.id,
				booking_date: selectedDate,
				start_time: selectedSlot.start_time
			});
			
			bookingSuccess = true;
			setTimeout(() => {
				goto('/client/bookings');
			}, 2000);
		} catch (err) {
			bookingError = err.message;
		} finally {
			bookingLoading = false;
		}
	}

	function formatPrice(price) {
		return new Intl.NumberFormat('pt-BR', {
			style: 'currency',
			currency: 'BRL'
		}).format(price);
	}

	function formatDuration(minutes) {
		const hours = Math.floor(minutes / 60);
		const mins = minutes % 60;
		if (hours > 0 && mins > 0) return `${hours}h ${mins}min`;
		if (hours > 0) return `${hours}h`;
		return `${mins}min`;
	}

	function calculateFinalPrice(price) {
		if (!currentDiscount) return price;
		return price * (1 - currentDiscount.discount_percentage / 100);
	}
</script>

{#if loading}
	<div class="max-w-7xl mx-auto px-4 py-12 text-center">
		<div class="text-gray-600">Carregando...</div>
	</div>
{:else if error}
	<div class="max-w-7xl mx-auto px-4 py-12">
		<div class="bg-red-100 text-red-700 p-4 rounded-lg">
			{error}
		</div>
	</div>
{:else if service}
	<div class="max-w-7xl mx-auto px-4 py-8">
		<button
			on:click={() => goto('/services')}
			class="mb-4 text-indigo-600 hover:text-indigo-700"
		>
			← Voltar para serviços
		</button>

		<div class="grid lg:grid-cols-3 gap-8">
			<!-- Service Info -->
			<div class="lg:col-span-2">
				<div class="bg-white rounded-lg shadow-lg overflow-hidden">
					<div class="h-64 bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
						<span class="text-9xl">{service.service_type_icon}</span>
					</div>

					<div class="p-8">
						<div class="flex items-center justify-between mb-4">
							<span class="px-3 py-1 bg-indigo-100 text-indigo-700 rounded-full text-sm">
								{service.service_type_name}
							</span>
							{#if service.avg_rating > 0}
								<span class="text-yellow-600">
									⭐ {Number(service.avg_rating).toFixed(1)} ({service.review_count} avaliações)
								</span>
							{/if}
						</div>

						<h1 class="text-4xl font-bold mb-4">{service.name}</h1>

						<div class="mb-6">
							<h3 class="text-lg font-semibold mb-2">Sobre o serviço</h3>
							<p class="text-gray-700">{service.description}</p>
						</div>

						<div class="border-t pt-6">
							<h3 class="text-lg font-semibold mb-2">Prestador</h3>
							<div class="flex items-center gap-4">
								<div class="w-12 h-12 bg-indigo-600 rounded-full flex items-center justify-center text-white text-xl font-bold">
									{service.provider_name.charAt(0)}
								</div>
								<div>
									<div class="font-semibold">{service.provider_name}</div>
									<div class="text-sm text-gray-600">
										{service.city}, {service.state}
									</div>
								</div>
							</div>
						</div>

						<div class="border-t pt-6 mt-6">
							<h3 class="text-lg font-semibold mb-4">Opções de Serviço</h3>
							<div class="space-y-3">
								{#each service.variations as variation}
									<div class="border rounded-lg p-4">
										<div class="flex justify-between items-center">
											<div>
												<div class="font-semibold">{variation.name}</div>
												<div class="text-sm text-gray-600">
													Duração: {formatDuration(variation.duration_minutes)}
												</div>
											</div>
											<div class="text-xl font-bold text-indigo-600">
												{formatPrice(variation.price)}
											</div>
										</div>
									</div>
								{/each}
							</div>
						</div>
					</div>
				</div>
			</div>

			<!-- Booking Panel -->
			<div class="lg:col-span-1">
				<div class="bg-white rounded-lg shadow-lg p-6 sticky top-4">
					<h2 class="text-2xl font-bold mb-6">Agendar Serviço</h2>

					{#if bookingSuccess}
						<div class="bg-green-100 text-green-700 p-4 rounded-lg mb-4">
							✅ Serviço agendado com sucesso! Redirecionando...
						</div>
					{:else}
						{#if bookingError}
							<div class="bg-red-100 text-red-700 p-3 rounded-lg mb-4 text-sm">
								{bookingError}
							</div>
						{/if}

						<div class="mb-4">
							<label class="block text-sm font-medium text-gray-700 mb-2">
								Escolha o serviço
							</label>
							<select
								bind:value={selectedVariation}
								class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
							>
								{#each service.variations as variation}
									<option value={variation}>
										{variation.name} - {formatPrice(variation.price)}
									</option>
								{/each}
							</select>
						</div>

						<div class="mb-4">
							<label class="block text-sm font-medium text-gray-700 mb-2">
								Data
							</label>
							<input
								type="date"
								bind:value={selectedDate}
								min={new Date().toISOString().split('T')[0]}
								class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
							/>
						</div>

						{#if availableSlots.length > 0}
							<div class="mb-4">
								<label class="block text-sm font-medium text-gray-700 mb-2">
									Horários disponíveis
								</label>
								<div class="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
									{#each availableSlots as slot}
										<button
											on:click={() => selectedSlot = slot}
											class="px-3 py-2 border rounded-lg text-sm {selectedSlot === slot ? 'bg-indigo-600 text-white border-indigo-600' : 'border-gray-300 hover:border-indigo-500'}"
										>
											{slot.start_time}
										</button>
									{/each}
								</div>
							</div>
						{:else if selectedDate}
							<div class="mb-4 p-3 bg-yellow-100 text-yellow-700 rounded-lg text-sm">
								Nenhum horário disponível para esta data
							</div>
						{/if}

						{#if selectedVariation && selectedSlot}
							<div class="mb-6 p-4 bg-gray-50 rounded-lg">
								<div class="text-sm text-gray-600 mb-2">Resumo</div>
								<div class="font-semibold">{selectedVariation.name}</div>
								<div class="text-sm text-gray-600">
									{selectedDate} às {selectedSlot.start_time}
								</div>
								<div class="text-sm text-gray-600">
									Duração: {formatDuration(selectedVariation.duration_minutes)}
								</div>
								<div class="text-xl font-bold text-indigo-600 mt-2">
									Total: {formatPrice(selectedVariation.price)}
								</div>
							</div>
						{/if}

						<button
							on:click={handleBooking}
							disabled={!selectedSlot || bookingLoading}
							class="w-full py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 font-semibold"
						>
							{bookingLoading ? 'Agendando...' : 'Confirmar Agendamento'}
						</button>

						{#if !$auth.user}
							<p class="text-sm text-gray-600 text-center mt-4">
								Você precisa estar logado para agendar
							</p>
						{/if}
					{/if}
				</div>
			</div>
		</div>
	</div>
{/if}


		<!-- Reviews Section -->
		{#if service}
			<div class="lg:col-span-3 mt-8">
				<ReviewsList providerId={service.provider_id} />
			</div>
		{/if}
	</div>
</div>
