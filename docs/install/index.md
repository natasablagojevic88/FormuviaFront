# Installation

This part is for whoever installs Formuvia and keeps it running. People who only use the application do not need it.

## What Formuvia is made of

| Part | What it is |
|---|---|
| **Database** | PostgreSQL 18 or newer. Formuvia keeps everything in it: your tables and their records, users, roles, reports, jobs, processes. It creates and extends its own tables on every start, so there are no migration scripts to run. |
| **Server** | A Java application (Java 25) running in Tomcat 11. It serves the API under `/api/...`. |
| **Web client** | What people open in the browser. It is packed together with the server, so one address serves both. |
| **Files** | A folder where the files people upload into the fields of tables are kept. |

## Ways to install

| Way | When |
|---|---|
| [Docker](/install/docker) | The quickest. One command starts the database and the application on one machine, with Docker or Portainer. |
| [Tomcat](/install/tomcat) | Your own Tomcat and PostgreSQL, without containers. You download one file, `Formuvia.war`, and put it in Tomcat. |
| [Kubernetes](/install/kubernetes) | You already have a cluster. The same image as for Docker, installed with one command, with the database, the address and the certificate. |

To build the WAR from the source yourself, see the [server README](https://github.com/natasablagojevic88/Formuvia#installation).

## After installing

Formuvia starts with one account, **`admin`**, whose password was set during installation. Sign in with it and change the password right away, as described in [Change your password](/getting-started#change-your-password). Then follow the first steps shown on the home page: roles, users, the model.

If the application was already built in another installation, you do not have to build it again: [Schema transfer](/schema-transfer) brings it over from a file, as long as this one is still empty.
