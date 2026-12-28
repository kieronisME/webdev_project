This report will outline how I was able to host my dropbox application on the cloud via Amazon Web Service and how I was able to use Grafana to track what was going on within the application's life span.

For this report I will give a brief introduction to what the dropbox application is and its purpose, then I will describe each Amazon Web Service technology I utilised to host the application online, and finally finish with an example of how each technology would be used during a standard user interaction with the application.

#### Dropbox

This application is a dropbox website. Its primary objective is to create a place where one can store their photos, texts, or files online in a private location. Here one can view whatever has been stored within the dropbox, download whatever is in the dropbox, and delete whatever is in the dropbox. Finally everything within the dropbox is protected via password and email verification.

#### Overall architecture

The architecture starts with the local code I have on my computer. It has the application's front end and backend, dockerfile and yml files. It also contains files that are responsible for managing github interactions such as checks, deployfrontend, and publish.

The aforementioned checks.yaml, deploy frontend.yaml, and publish.yaml are responsible for the first steps to getting my code up to Amazon Web Service in not just a correct manner, but a clean and formatted one. All of these files are found in the .github folder, these files will have code containing instructions as to how github should treat the code when pushed into a new branch.

Checks.yaml is responsible for running tests on the code to see if either lint checks can pass on my code base and if prettier checks pass on my code base. lint checks for syntactical errors and prettier checks for formatting issues. These checks will be done when the code is pushed and if they pass the next github instruction (action) is performed named publish.

publish is responsible for pushing my code up to Amazon Web Service it uses AWS_ROLE_ARN i have in my github actions secrets to utilise a role I created within Amazon Web Service to push my code up to the cloud. There will be more on github but for now I can start explaining how Amazon Web Service uses my code and hosts it on the cloud.

Like I just mentioned my code is pushed up to Amazon Web Service through a role i created within Amazon Web Service, this role is an IAM role named dropbox-publish-role within Amazon Web Service. What it does exactly is allow my repository to push code up to my ECR. My ECR or elastic container registry is a place in the Amazon Web Service architecture that allows for the storing of code. Here versions of my code that i push up will be stored.

There is still a myriad of things that must happen before my code can be shown online after storage of it on ecr the first aspect to tackle since we are talking about IAM roles is all the other Iam roles

- dropbox-grafana-cloudwatch
- dropbox-task-role
- ecsTaskExecutionRole

dropbox-grafana-cloudwatch purpose is to allow grafana to assume a role in my Amazon Web Service account to read cloudwatch metrics

ecsTaskExecutionRole purpose is to allow my ECS to pull images from my ecr fetch secrets from my ssm parameter store and write container logs to cloudwatch

dropbox-task-role this role is what allows the uploading downloading and deleting of files from my s3 bucket

These roles are given to various parts of my infrastructure.

The next part of my architecture I want to talk about is my ECS. My ECS is responsible for holding my load balancer, my target groups and where i write my security group rules.

My load balancers purpose within the ecs is to check the health status of my various tasks by looking at their state within my target groups. target groups hold the IP address of my tasks and my tasks are the server my application will eventually run on, they are the computer and how they work in terms of cpu usage env variables etc.. are defined within task definitions. both clusters tasks and task definitions are located within my ECS.

before moving on I want to touch on my security groups

- dropbox-db-sg -> allows only ecs to connect to RDS on port 3306
- dropbox_abl-sg -> only cloud front can reach my load balancer on port 80
- notes-alb-sg ->for my load balancer allows inbound from port 80 from http and outbound to ECS
- dropbox-sg -> for ecs allows inbound TCP on port 8000 only from the Load Balancer, and outbound to the internet to RDS and S3

The next aspect I should talk about is my RDS this is my database that stores user account passwords and file metadata.

the next aspect to tackle is my S3 bucket. This is where I store the various files that are put onto the application. The s3 bucket also caches states of the front end though a github role named deploy-frontend.yml. this pushes states of my front end up to my s3 caching my front end images so they can be fetched when needed by the user.

SSM Parameter Store holds the app's secrets and configuration (DB password, JWT secret, S3 bucket, API URL, Grafana OTLP endpoint and token) so ECS can inject them securely at runtime.

The last aspect I should explain is my cloud front CloudFront is the public HTTPS entry point that serves the static React frontend from S3 with edge caching and forwards /api/ requests to the Application Load Balancer.

now that the infrastructure has been set down this is the full process of the website

User clicks something on the frontend that requires an /api/ route. CloudFront redirects that traffic to the load balancer within the ECS. The load balancer will check the health status of the ip addresses stored within the target groups, these IP addresses have the tasks I will run the application on. If the health checks pass the tasks will do whatever it is the user asked them to do on the frontend.

#### Observability and Monitoring

To see what the application is doing once it is running in production, the tasks send telemetry to Grafana Cloud. This is set up through OpenTelemetry, which is an open standard for collecting logs, traces and metrics from an application and sending them to a managed service where they can be searched and queried. In the task definition I set three environment variables to configure this OTEL_SERVICE_NAME is set to dropbox-api, OTEL_EXPORTER_OTLP_PROTOCOL is set to http/protobuf, and the endpoint and headers are read from SSM Parameter Store using ValueFrom so that no secret is stored in the repository or the image. The endpoint is the address of my Grafana Cloud stack's OTLP gateway, and the headers contain a Base64 encoded instance ID and access policy token.

Logs are written with pino and pino-http. Every request that reaches the Express app produces one structured JSON line containing the method, the path, the response status code and the response time. Because OpenTelemetry is loaded before the app starts, the instrumentation captures these logs and exports them to Loki alongside a trace ID. This means that from a single log line in Grafana I can click the trace ID and see the spans for that request, including the database query against RDS. Application-level settings such as secrets are never logged, which keeps sensitive data out of the logs.

Metrics come from the same OpenTelemetry setup. The auto-instrumentation for Node.js, Express and mysql2 emits request counts, request durations and database timings, and these are sent to the Prometheus endpoint of my Grafana Cloud stack. I also added CloudWatch as a second data source in Grafana by creating an IAM role that Grafana Cloud is allowed to assume. This role only has read access to CloudWatch metrics, which allows the dashboard to show the ECS CPU and memory utilisation, the number of healthy hosts behind the load balancer, and the RDS CPU and connection count.

In Grafana I built a dashboard that a person on call could use to tell whether the service is healthy. It shows the request rate for the API, the error rate of 5xx responses, the response time at the 95th percentile, the number of running ECS tasks, the ECS CPU and memory usage, and the health of the database. Having both the application metrics and the AWS infrastructure metrics in one place means that a problem can be traced to the correct layer, for example whether a slowdown is caused by the application code or by a saturated task or database.

Finally I set up alerting in Grafana. A contact point sends email notifications, and there is an alert rule that fires when the error rate of the API rises above a threshold for a sustained period. Alerts like this are what would page someone on call before users start reporting problems, and the threshold and pending period are chosen so that a short spike does not cause a false alarm. This completes the observability side of the architecture: the application is not only hosted on AWS, but it is also monitored so that its behaviour can be understood while it is running in production.