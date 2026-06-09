module.exports = {
    apps: [
        {
            name: "cfn-prod",
            script: "./dist/index.js",
            env: {
                NODE_ENV: "prod"
            },
        },
    ]
}