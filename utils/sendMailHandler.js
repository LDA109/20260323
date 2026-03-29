let nodemailer = require('nodemailer')
const transporter = nodemailer.createTransport({
    host: "sandbox.smtp.mailtrap.io",
    port: 587,
    secure: false,
    auth: {
        user: "8e2d89af28e798",
        pass: "35b6b526fa88de",
    },
});
module.exports = {
    sendMail: async function (to, url) {
        await transporter.sendMail({
            from: '"admin@" <admin@nnptud.com>',
            to: to,
            subject: "mail reset passwrod",
            text: "lick vo day de doi passs", // Plain-text version of the message
            html: "lick vo <a href=" + url + ">day</a> de doi passs", // HTML version of the message
        });
    },
    sendPasswordEmail: async function (to, username, password) {
        await transporter.sendMail({
            from: '"NNPTUD Admin" <admin@nnptud.com>',
            to: to,
            subject: "Tài khoản đã được tạo - Mật khẩu tạm thời",
            text: `Xin chào ${username},\n\nTài khoản của bạn đã được tạo thành công.\n\nThông tin đăng nhập:\nUsername: ${username}\nEmail: ${to}\nMật khẩu: ${password}\n\nVui lòng đăng nhập và thay đổi mật khẩu của bạn.\n\nBest regards,\nNNPTUD Admin`,
            html: `
                <h2>Xin chào ${username},</h2>
                <p>Tài khoản của bạn đã được tạo thành công.</p>
                <h3>Thông tin đăng nhập:</h3>
                <ul>
                    <li><strong>Username:</strong> ${username}</li>
                    <li><strong>Email:</strong> ${to}</li>
                    <li><strong>Mật khẩu:</strong> ${password}</li>
                </ul>
                <p>Vui lòng đăng nhập và thay đổi mật khẩu của bạn.</p>
                <p>Best regards,<br/>NNPTUD Admin</p>
            `
        });
    }
}