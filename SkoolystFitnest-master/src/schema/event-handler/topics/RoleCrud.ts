export default class RoleCrud {
    context: any;
    topic: string;
    payload: any;
    constructor(context: any, topic: string, payload: any) {
        this.context = context;
        this.topic = topic;
        this.payload = payload;
    }
    async run() {
        try {
            if (this.payload && this.payload.data && this.payload.data.role) {
                const { type } = this.payload;
                const { role, permissions } = this.payload.data;
                if (type === 'CREATE') {
                    await this.context.role.save({ ...role, ...{ permissions } });
                } else if (type === 'UPDATE') {
                    await this.context.role.save({ ...role, ...{ permissions } });
                }
            }
        } catch (error: any) {
            console.log('RoleCrud Error: ', error);
        }
    }
}