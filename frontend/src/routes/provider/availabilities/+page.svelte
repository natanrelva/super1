<script>
	import { onMount } from 'svelte';
	import { auth } from '$lib/stores/auth';
	import { api } from '$lib/api';
	import { goto } from '$app/navigation';

	let availabilities = [];
	let loading = true;
	let showForm = false;
	let error = '';
	let success = '';

	// Form data
	let dayOfWeek = '';
	let startTime = '';
	let endTime = '';

	const daysOfWeek = [
		{ value: 0, label: 'Domingo' },
		{ value: 1, label: 'Segunda-feira' },
		{ value: 2, label: 'Terça-feira' },
		{ value: 3, label: 'Quarta-feira' },
		{ value: 4, label: 'Quinta-feira' },
		{ value: 5, label: 'Sexta-feira' },
		{ value: 6, label: 'Sábado' }
	];

	onMount(async () => {
		if (!$auth.user || $auth.user.role !== 'provider') {
			goto('/login');
			return;
		}
		await loadAvailabilities();
	});

	async function loadAvailabilities() {
		loading = true;
		try {
			const response = await api.get('/provider/availabilities');
			availabilities = response.availabilities;
		} catch (err) {
			console.error('Error loading availabilities:', err);
		} finally {
			loading = false;
		}
	}

	async function handleSubmit() {
		error = '';
		success = '';

		if (!dayOfWeek || !startTime || !endTime) {
			error = 'Preencha todos os campos';
			return;
		}

		if (startTime >= endTime) {
			error = 'Horário de término deve ser após o horário de início';
			return;
		}

		try {
			await api.post('/provider/availabilities', {
				day_of_week: parseInt(dayOfWeek),
				start_time: startTime,
				end_time: endTime
			});

			success = 'Disponibilidade adicionada com sucesso!';
			showForm = false;
			dayOfWeek = '';
			startTime = '';
			endTime = '';
			await loadAvailabilities();
		} catch (err) {
			error = err.message;
		}
	}

	async function deleteAvailability(id) {
		if (!confirm('Tem certeza que deseja remover esta disponibilidade?')) {
			return;
		}

		try {
			await api.delete(`/provider/availabilities/${id}`);
			success = 'Disponibilidade removida com sucesso!';
			await loadAvailabilities();
		} catch (err) {
			error = err.message;
		}
	}

	function getDayName(dayOfWeek) {
		return daysOfWeek.find(d => d.value === dayOfWeek)?.label || '';
	}

	function groupByDay(availabilities) {
		const grouped = {};
		availabilities.forEach(avail => {
			if (!grouped[avail.day_of_week]) {
				grouped[avail.day_of_week] = [];
			}
			grouped[avail.day_of_week].push(avail);
		});
		return grouped;
	}

	$: groupedAvailabilities = groupByDay(availabilities);
</script>

<div class="max-w-6xl mx-auto px-4 py-8">
	<div class="flex justify-between items-center mb-8">
		<div>
			<h1 class="text-4xl font-bold mb-2">Disponibilidades</h1>
			<p class="text-gray-600">Gerencie seus horários de atendimento</p>
		</div>
		<button
			on:click={() => showForm = !showForm}
			class="px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold"
		>
			{showForm ? '❌ Cancelar' : '➕ Adicionar Horário'}
		</button>
	</div>

	{#if error}
		<div class="mb-6 p-4 bg-red-100 text-red-700 rounded-lg">
			{error}
		</div>
	{/if}

	{#if success}
		<div class="mb-6 p-4 bg-green-100 text-green-700 rounded-lg">
			{success}
		</div>
	{/if}

	<!-- Add Form -->
	{#if showForm}
		<div class="bg-white rounded-lg shadow-lg p-6 mb-8">
			<h2 class="text-xl font-bold mb-4">Adicionar Disponibilidade</h2>
			<form on:submit|preventDefault={handleSubmit}>
				<div class="grid md:grid-cols-3 gap-4 mb-4">
					<div>
						<label for="dayOfWeek" class="block text-sm font-medium text-gray-700 mb-2">
							Dia da Semana
						</label>
						<select
							id="dayOfWeek"
							bind:value={dayOfWeek}
							required
							class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
						>
							<option value="">Selecione</option>
							{#each daysOfWeek as day}
								<option value={day.value}>{day.label}</option>
							{/each}
						</select>
					</div>

					<div>
						<label for="startTime" class="block text-sm font-medium text-gray-700 mb-2">
							Horário Início
						</label>
						<input
							id="startTime"
							type="time"
							bind:value={startTime}
							required
							class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
						/>
					</div>

					<div>
						<label for="endTime" class="block text-sm font-medium text-gray-700 mb-2">
							Horário Término
						</label>
						<input
							id="endTime"
							type="time"
							bind:value={endTime}
							required
							class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500"
						/>
					</div>
				</div>

				<button
					type="submit"
					class="w-full px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-semibold"
				>
					Adicionar
				</button>
			</form>
		</div>
	{/if}

	<!-- Availabilities List -->
	{#if loading}
		<div class="text-center py-12">
			<div class="text-gray-600">Carregando...</div>
		</div>
	{:else if availabilities.length === 0}
		<div class="bg-white rounded-lg shadow p-12 text-center">
			<div class="text-6xl mb-4">📅</div>
			<h2 class="text-2xl font-semibold text-gray-700 mb-4">
				Nenhuma disponibilidade cadastrada
			</h2>
			<p class="text-gray-600 mb-6">
				Adicione seus horários de atendimento para receber contratações
			</p>
			<button
				on:click={() => showForm = true}
				class="inline-block px-6 py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700"
			>
				Adicionar Primeiro Horário
			</button>
		</div>
	{:else}
		<div class="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
			{#each daysOfWeek as day}
				{#if groupedAvailabilities[day.value]}
					<div class="bg-white rounded-lg shadow p-6">
						<h3 class="text-lg font-bold mb-4 text-indigo-600">
							{day.label}
						</h3>
						<div class="space-y-3">
							{#each groupedAvailabilities[day.value] as avail}
								<div class="flex items-center justify-between p-3 bg-gray-50 rounded">
									<div>
										<div class="font-medium">
											{avail.start_time} - {avail.end_time}
										</div>
									</div>
									<button
										on:click={() => deleteAvailability(avail.id)}
										class="text-red-600 hover:text-red-700"
										title="Remover"
									>
										🗑️
									</button>
								</div>
							{/each}
						</div>
					</div>
				{/if}
			{/each}
		</div>
	{/if}
</div>
