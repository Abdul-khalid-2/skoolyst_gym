export default class PermissionCrud {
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
            if (this.payload && this.payload.data && this.payload.data.permission) {
                const { type } = this.payload;
                const { permission } = this.payload.data;
                if (type === 'CREATE') {
                    await this.context.permission.save(permission);
                } else if (type === 'UPDATE') {
                    await this.context.permission.save(permission);
                }
            }
        } catch (error: any) {
            console.log('PermissionCrud Error: ', error);
        }
    }
}