import { run, type KitRequest } from './run';

process.on('message', async (request: KitRequest) => {
    try {
        process.send?.({result: await run(request, (progress) => process.send?.({progress}))});
    } catch (error) {
        process.send?.({error: error instanceof Error ? error.message : String(error)});
    }
    process.disconnect?.();
});
