ALPHA STUDIOS
A Bhuparti Enterprise

Open the website

Extract the ZIP and open index.html in a browser. Keep the assets folder and the web files together. The site uses plain HTML, CSS and JavaScript and needs no installation or build step.

Update the contact details

Open contact.js in a text editor. Replace hello@alphastudios.example with the studio email address and +91 00000 00000 with the business phone number, including the country code. Keep the quotation marks. Save and reload the page.

Each contact link activates when you replace its sample value. With a real email address, visitors can open a draft in their own email app and decide when to send it. The form also lets visitors copy the brief. There is no server-side submission, analytics or database.

Navigation and motion

Scroll through the camera lens to see the services, then continue through Schools, Businesses and About. Video and text follow the scroll in both directions. The Schools and Businesses links take you directly to their project options. Reduced motion and very short windows use ordinary scrolling.

Use the pause button in the header to pause the background videos. The site loads clips as they come into view. People with reduced motion enabled or a browser reporting data saving see still frames until they choose to play the videos.

The Alpha Studios brand, A Bhuparti Enterprise and Back to top share a row above the Contact, Explore and Services links.

Edit the content

index.html contains the main website text and layout.
app.js contains the two audience slides, the service descriptions and the lens animation. If you replace cinema.webp, update the photograph dimensions, lens centre and glass radii in configureLens and renderLens to match the new image.
journey.js controls scrolling after the lens. When replacing videos, update their posters and aspect ratios in index.html and focal positions in journey.js.
motion.js manages inline, muted video playback. The opening lens.mp4 combines the original camera image with a film of light particles. Both it and cinema.webp should be updated together.
styles.css contains the base layout and controls. studio.css contains the glass effects, cinematic styling and responsive refinements.
reel.js controls the 12-second concept montage. Its scenes use start times in seconds in index.html. The pictures and animated titles are synced to Light on Film, an original instrumental generated with Sound and trimmed to fit the montage.
assets contains the images, the showreel MP3, icon, Inter and Instrument Serif fonts, and font licences.
Imagery.md records the original image prompts. Footage.md credits the illustrative stock footage used to make the site videos under assets/films. The clips are examples of a visual style and do not show Alpha Studios clients.

Before a public launch

Confirm the listed services and contact details with the studio. The images and reel are illustrative concepts. You can replace them with approved studio work. Upload the updated site to your hosting provider or ask for a new private preview. Editing this local copy does not change the hosted version automatically.
