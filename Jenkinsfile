node {

    properties([
        parameters([
            string(name: 'DOCKER_REPOSITORY', defaultValue: 'dockerforge.ign.fr:5000'),
        ])
    ])

    try {
        stage('Clone repository') {
            checkout scm
        }

        //def version = readFile "${env.WORKSPACE}/VERSION"
        def image

        if (! env.BRANCH_NAME) {
            error("No branch name !")
        }

        stage('Build Docker image') {
            image = docker.build("msq/geocaptcha:latest", "-f Dockerfile --build-arg http_proxy=${env.http_proxy} --build-arg https_proxy=${env.https_proxy} .")
        }

        stage('Push image to dockerforge registry') {

            docker.withRegistry("http://${params.DOCKER_REPOSITORY}") {
                image.push()
             }
        }

        currentBuild.result = "SUCCESS"
    } catch (e) {
        currentBuild.result = "FAILURE"
    } finally {
        cleanWs()
    }
}

