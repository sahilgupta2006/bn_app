# bn_app

How to run the app?

- First download postgresql database, then run the db_setup.sql file in the psql shell using \i D:/path/to/sql/file
- Then in the mobile directory, do npm install
- then do, npx react-native run-android (for android ofc)
- now open another terminal and there go to the backend directory and run node index.js

Devices:
- If you are using android emulator then fair and good
- If you want to run on actual device, configure developer mode and enable usb debugging
- In case of any errors, take help from ChatGPT in this step
