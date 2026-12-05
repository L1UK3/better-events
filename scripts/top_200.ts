import {
	getChampionshipPoints,
	getTopPlayers,
} from "#/web/championship_points";

const allPlayers = await getChampionshipPoints();
const topPlayers = getTopPlayers(allPlayers);
console.log(JSON.stringify(topPlayers, null, 2));
