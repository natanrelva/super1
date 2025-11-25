<script>
	import { api } from '$lib/api';
	import { auth } from '$lib/stores/auth';
	import { goto } from '$app/navigation';

	let name = '';
	let email = '';
	let password = '';
	let role = 'client';
	let phone = '';
	let city = '';
	let state = '';
	let error = '';
	let loading = false;

	async function handleRegister() {
		error = '';
		loading = true;

		try {
			const data = { name, email, password, role };
			if (phone) data.phone = phone;
			if (city) data.city = city;
			if (state) data.state = state;

			const response = await api.post('/auth/register', data);
			auth.login(response.user, response.token);
			
			// Redirect based on role
			if (response.user.role === 'provider') {
				goto('/provider/dashboard');
			} else {
				goto('/services');
			}
		} catch (err) {
			error = err.message;
		} finally {
			loading = false;
		}
	}
</script>

<div class="max-w-2xl mx-auto px-4 py-12">
	<div class="bg-white rounded-lg shadow-lg p-8">
		<h1 class="text-3xl font-bold text-center mb-8">Cadastrar</h1>

		{#if error}
			<div class="mb-4 p-3 bg-red-100 text-red-700 rounded">
				{error}
			</div>
		{/if}

		<form on:submit|preventDefault={handleRegister}>
			<div class="mb-4">
				<label class="block text-sm font-medium text-gray-700 mb-2">
					Tipo de Conta
				</label>
				<div class="flex gap-4">
					<label class="flex items-center">
						<input
							type="radio"
							bind:group={role}
							value="client"
							class="mr-2"
						/>
						<span>Cliente</span>
					</label>
					<label class="flex items-center">
						<input
							type="radio"
							bind:group={role}
							value="provider"
							class="mr-2"
						/>
						<span>Prestador de Serviços</span>
					</label>
				</div>
			</div>

			<div class="grid md:grid-cols-2 gap-4 mb-4">
				<div>
					<label for="name" class="block text-sm font-medium text-gray-700 mb-2">
						Nome Completo *
					</label>
					<input
						id="name"
						type="text"
						bind:value={name}
						required
						class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
					/>
				</div>

				<div>
					<label for="email" class="block text-sm font-medium text-gray-700 mb-2">
						Email *
					</label>
					<input
						id="email"
						type="email"
						bind:value={email}
						required
						class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
					/>
				</div>
			</div>

			<div class="grid md:grid-cols-2 gap-4 mb-4">
				<div>
					<label for="password" class="block text-sm font-medium text-gray-700 mb-2">
						Senha * (mínimo 6 caracteres)
					</label>
					<input
						id="password"
						type="password"
						bind:value={password}
						required
						minlength="6"
						class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
					/>
				</div>

				<div>
					<label for="phone" class="block text-sm font-medium text-gray-700 mb-2">
						Telefone
					</label>
					<input
						id="phone"
						type="tel"
						bind:value={phone}
						class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
					/>
				</div>
			</div>

			<div class="grid md:grid-cols-2 gap-4 mb-6">
				<div>
					<label for="city" class="block text-sm font-medium text-gray-700 mb-2">
						Cidade
					</label>
					<input
						id="city"
						type="text"
						bind:value={city}
						class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
					/>
				</div>

				<div>
					<label for="state" class="block text-sm font-medium text-gray-700 mb-2">
						Estado (UF)
					</label>
					<input
						id="state"
						type="text"
						bind:value={state}
						maxlength="2"
						class="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
						placeholder="SP"
					/>
				</div>
			</div>

			<button
				type="submit"
				disabled={loading}
				class="w-full py-3 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 font-semibold"
			>
				{loading ? 'Cadastrando...' : 'Cadastrar'}
			</button>
		</form>

		<div class="mt-6 text-center">
			<p class="text-gray-600">
				Já tem uma conta?
				<a href="/login" class="text-indigo-600 hover:text-indigo-700 font-semibold">
					Entrar
				</a>
			</p>
		</div>
	</div>
</div>
